import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { cp, mkdtemp, mkdir, readFile, readdir, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const cli = 'bin/learning-toolkit.mjs';

function sha256(content) {
  return createHash('sha256').update(content).digest('hex');
}

async function filesUnder(root, directory = root) {
  const files = {};
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) Object.assign(files, await filesUnder(root, absolute));
    else files[path.relative(root, absolute).split(path.sep).join('/')] = await readFile(absolute);
  }
  return files;
}

async function writeRelease(root, release, licenses = ['licenses/offline-fixture.txt'], skills = ['discovery-fixture']) {
  const files = await filesUnder(root);
  delete files['release.json'];
  const fileHashes = Object.fromEntries(Object.entries(files).map(([name, content]) => [name, sha256(content)]));
  const alpha = release.startsWith('0.1.0-alpha.');
  const treeInput = Object.keys(files).sort().flatMap((name) => {
    let content = files[name];
    if (/\.(?:css|html|js|json|md|mjs|svg|txt|yaml|yml)$/i.test(name)) {
      if (alpha) content = content.filter((byte, i) => byte !== 13 || content[i + 1] !== 10);
      else content = Buffer.from(content.toString('utf8').replaceAll('\r\n', '\n'));
    }
    return [Buffer.from(`${name}\0${content.length}\0`), content];
  });
  await writeFile(path.join(root, 'release.json'), JSON.stringify({
    manifest_version: '1.0', release, tag: `v${release}`,
    commit: release.startsWith('0.1.0-alpha.') ? 'ab'.repeat(32) : '0123456789abcdef0123456789abcdef01234567',
    source: 'https://example.com/learning-toolkit',
    package_sha256: sha256(Buffer.concat(treeInput)), files: fileHashes,
    skills, licenses,
    compatibility: { node: '>=22', source: '1.0', profile: '1.0' }
  }, null, 2));
}

async function createPackage(t, release = '0.0.0-test.1') {
  const parent = await mkdtemp(path.join(tmpdir(), 'learning-install-'));
  t.after(() => rm(parent, { recursive: true, force: true }));
  const root = path.join(parent, 'package');
  await mkdir(path.join(root, 'skills', 'discovery-fixture', 'references'), { recursive: true });
  await mkdir(path.join(root, 'skills', 'discovery-fixture', 'scripts'), { recursive: true });
  await mkdir(path.join(root, 'skills', 'discovery-fixture', 'assets'), { recursive: true });
  await mkdir(path.join(root, 'bin'), { recursive: true });
  await mkdir(path.join(root, 'node_modules', 'offline-fixture'), { recursive: true });
  await mkdir(path.join(root, 'src'), { recursive: true });
  await mkdir(path.join(root, 'schemas'), { recursive: true });
  await mkdir(path.join(root, 'licenses'), { recursive: true });
  await writeFile(path.join(root, 'skills', 'discovery-fixture', 'SKILL.md'), '---\nname: discovery-fixture\ndescription: Validate project discovery.\n---\nRead references/contract.md and assets/checklist.txt; run scripts/check.mjs.\n');
  await writeFile(path.join(root, 'skills', 'discovery-fixture', 'references', 'contract.md'), '# Complete reference\n');
  await writeFile(path.join(root, 'skills', 'discovery-fixture', 'scripts', 'check.mjs'), 'console.log("offline-ok");\n');
  await writeFile(path.join(root, 'skills', 'discovery-fixture', 'assets', 'checklist.txt'), 'complete\n');
  await writeFile(path.join(root, 'bin', 'offline.mjs'), '#!/usr/bin/env node\nimport { value } from "../node_modules/offline-fixture/index.js";\nconsole.log(value);\n');
  await writeFile(path.join(root, 'bin', 'learning-toolkit.mjs'), '#!/usr/bin/env node\nimport "../src/cli.js";\n');
  await writeFile(path.join(root, 'src', 'cli.js'), 'import { value } from "../node_modules/offline-fixture/index.js";\nconsole.log(value);\n');
  await writeFile(path.join(root, 'package.json'), '{"type":"module"}\n');
  await writeFile(path.join(root, 'package-lock.json'), '{"lockfileVersion":3}\n');
  await writeFile(path.join(root, 'schemas', 'lesson-source.schema.json'), '{}\n');
  await writeFile(path.join(root, 'schemas', 'project-profile.schema.json'), '{}\n');
  await writeFile(path.join(root, 'licenses', 'offline-fixture.txt'), 'Fixture license\n');
  await writeFile(path.join(root, 'node_modules', 'offline-fixture', 'package.json'), '{"type":"module","exports":"./index.js"}\n');
  await writeFile(path.join(root, 'node_modules', 'offline-fixture', 'index.js'), 'export const value = "tool-offline-ok";\n');
  await writeRelease(root, release);
  return { parent, root };
}

function runInstall(packageRoot, project, ...args) {
  const result = spawnSync(process.execPath, [cli, 'install', '--package', packageRoot, '--project', project, '--format', 'json', ...args], {
    cwd: process.cwd(), encoding: 'utf8', env: {
      ...process.env,
      NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import=${pathToFileURL(path.resolve('tests/no-network.mjs')).href}`
    }
  });
  return { ...result, json: JSON.parse(result.stdout) };
}

function runVerify(project) {
  const result = spawnSync(process.execPath, [cli, 'verify', '--project', project, '--format', 'json'], {
    cwd: process.cwd(), encoding: 'utf8', env: {
      ...process.env,
      NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import=${pathToFileURL(path.resolve('tests/no-network.mjs')).href}`
    }
  });
  return { ...result, json: JSON.parse(result.stdout) };
}

test('refuses a symlinked discovery parent without writing outside the project', async (t) => {
  const { parent, root } = await createPackage(t);
  const project = path.join(parent, 'project');
  await mkdir(project);
  assert.equal(runInstall(root, project).status, 0);
  const outside = path.join(parent, 'outside');
  await mkdir(outside);
  await cp(path.join(project, '.agents', 'skills', 'discovery-fixture'), path.join(outside, 'discovery-fixture'), { recursive: true });
  await rm(path.join(project, '.agents', 'skills'), { recursive: true });
  await symlink(outside, path.join(project, '.agents', 'skills'));
  const second = await createPackage(t, '0.0.0-test.2');
  await writeFile(path.join(second.root, 'skills', 'discovery-fixture', 'references', 'contract.md'), '# External write\n');
  await writeRelease(second.root, '0.0.0-test.2');
  const result = runInstall(second.root, project);
  assert.notEqual(result.status, 0);
  assert.equal(await readFile(path.join(outside, 'discovery-fixture', 'references', 'contract.md'), 'utf8'), '# Complete reference\n');
});

test('refuses to overwrite an installed toolkit whose lock is missing', async (t) => {
  const { parent, root } = await createPackage(t);
  const project = path.join(parent, 'project');
  await mkdir(project);
  assert.equal(runInstall(root, project).status, 0);
  const tool = path.join(project, '.learning-toolkit', 'src', 'cli.js');
  const before = await readFile(tool, 'utf8');
  await rm(path.join(project, 'learning-toolkit.lock.json'));
  const result = runInstall(root, project);
  assert.equal(result.status, 1);
  assert.equal(result.json.diagnostics[0].code, 'INSTALL_MISSING');
  assert.equal(await readFile(tool, 'utf8'), before);
});

test('verify detects local edits and reinstall never silently overwrites them', async (t) => {
  const { parent, root } = await createPackage(t);
  const project = path.join(parent, 'project');
  await mkdir(project);
  assert.equal(runInstall(root, project).status, 0);
  assert.equal(runVerify(project).status, 0);
  const discovered = path.join(project, '.agents', 'skills', 'discovery-fixture', 'references', 'contract.md');
  await writeFile(discovered, 'local edit\n');
  const verification = runVerify(project);
  assert.equal(verification.status, 1);
  assert.ok(verification.json.diagnostics.some(({ code }) => code === 'INSTALL_MODIFIED'));
  const reinstall = runInstall(root, project);
  assert.equal(reinstall.status, 1);
  assert.ok(reinstall.json.diagnostics.some(({ code }) => code === 'INSTALL_MODIFIED'));
  assert.equal(await readFile(discovered, 'utf8'), 'local edit\n');
  const lockPath = path.join(project, 'learning-toolkit.lock.json');
  const originalLock = await readFile(lockPath, 'utf8');
  const changedLock = JSON.parse(originalLock);
  changedLock.release = '0.0.0-test.99';
  await writeFile(lockPath, JSON.stringify(changedLock));
  assert.ok(runVerify(project).json.diagnostics.some(({ code, file }) => code === 'INSTALL_MODIFIED' && file === 'learning-toolkit.lock.json'));
  await writeFile(lockPath, originalLock);
  changedLock.release = '0.0.0-test.1';
  changedLock.skills = [];
  await writeFile(lockPath, JSON.stringify(changedLock));
  assert.notEqual(runVerify(project).status, 0);
  await writeFile(lockPath, originalLock);
  await writeFile(path.join(project, '.learning-toolkit', 'release.json'), '{}\n');
  assert.ok(runVerify(project).json.diagnostics.some(({ code, file }) => code === 'INSTALL_MODIFIED' && file === '.learning-toolkit/release.json'));
});

test('rejects missing, corrupt, incompatible and traversing packages without changing an installation', async (t) => {
  const valid = await createPackage(t);
  const project = path.join(valid.parent, 'project');
  await mkdir(project);
  assert.equal(runInstall(valid.root, project).status, 0);
  const before = await readFile(path.join(project, 'learning-toolkit.lock.json'), 'utf8');
  const cases = [
    ['PACKAGE_FILE_MISSING', async (root) => rm(path.join(root, 'skills', 'discovery-fixture', 'assets', 'checklist.txt'))],
    ['PACKAGE_HASH_MISMATCH', async (root) => writeFile(path.join(root, 'skills', 'discovery-fixture', 'assets', 'checklist.txt'), 'corrupt\n')],
    ['PACKAGE_VERSION_UNSUPPORTED', async (root) => {
      const file = path.join(root, 'release.json');
      const manifest = JSON.parse(await readFile(file, 'utf8'));
      manifest.manifest_version = '2.0';
      await writeFile(file, JSON.stringify(manifest));
    }],
    ['PACKAGE_VERSION_UNSUPPORTED', async (root) => writeRelease(root, '0.1.0')],
    ['PACKAGE_VERSION_UNSUPPORTED', async (root) => {
      const file = path.join(root, 'release.json');
      await writeRelease(root, '0.1.0-alpha.1');
      const manifest = JSON.parse(await readFile(file, 'utf8'));
      manifest.tag = 'latest';
      await writeFile(file, JSON.stringify(manifest));
    }],
    ['PACKAGE_FILE_MISSING', async (root) => {
      const file = path.join(root, 'release.json');
      const manifest = JSON.parse(await readFile(file, 'utf8'));
      manifest.files['../outside'] = manifest.files['bin/offline.mjs'];
      await writeFile(file, JSON.stringify(manifest));
    }],
    ['PACKAGE_SYMLINK', async (root) => {
      await rm(path.join(root, 'skills', 'discovery-fixture', 'assets', 'checklist.txt'));
      await symlink(path.join(root, 'outside.txt'), path.join(root, 'skills', 'discovery-fixture', 'assets', 'checklist.txt'));
      await writeFile(path.join(root, 'outside.txt'), 'escape\n');
    }]
  ];
  for (const [code, damage] of cases) {
    const damaged = await createPackage(t, '0.0.0-test.2');
    await damage(damaged.root);
    const result = runInstall(damaged.root, project);
    assert.equal(result.status, 1, JSON.stringify(result.json));
    assert.equal(result.json.diagnostics[0].code, code);
    assert.equal(await readFile(path.join(project, 'learning-toolkit.lock.json'), 'utf8'), before);
    assert.equal(runVerify(project).status, 0);
  }
});

test('ignores an incomplete lock backup published before interruption', async (t) => {
  const first = await createPackage(t);
  const project = path.join(first.parent, 'project');
  await mkdir(project);
  assert.equal(runInstall(first.root, project).status, 0);
  const lockPath = path.join(project, 'learning-toolkit.lock.json');
  const before = await readFile(lockPath, 'utf8');
  const transaction = path.join(project, '.learning-toolkit-transaction-interrupted');
  await mkdir(transaction);
  await writeFile(path.join(transaction, 'lock-old-tmp'), '{partial');
  await writeFile(path.join(transaction, 'journal.json'), JSON.stringify({ hadToolkit: true, hadAgents: true, hadLock: true }));
  const verification = runVerify(project);
  assert.equal(verification.status, 0, verification.stderr || JSON.stringify(verification.json));
  assert.equal(await readFile(lockPath, 'utf8'), before);
});

test('recovers the previous complete installation after an interrupted upgrade', async (t) => {
  const first = await createPackage(t);
  const second = await createPackage(t, '0.0.0-test.2');
  const project = path.join(first.parent, 'project');
  await mkdir(project);
  assert.equal(runInstall(first.root, project).status, 0);
  const transaction = path.join(project, '.learning-toolkit-transaction-interrupted');
  await mkdir(transaction);
  await writeFile(path.join(transaction, 'journal.json'), JSON.stringify({ hadToolkit: true, hadAgents: true, hadLock: true }));
  await cp(path.join(project, 'learning-toolkit.lock.json'), path.join(transaction, 'lock-old'));
  await cp(path.join(project, '.learning-toolkit'), path.join(transaction, 'toolkit-old'), { recursive: true });
  await cp(path.join(project, '.agents'), path.join(transaction, 'agents-old'), { recursive: true });
  await rm(path.join(project, '.learning-toolkit'), { recursive: true });
  await rm(path.join(project, '.agents'), { recursive: true });
  await cp(second.root, path.join(project, '.learning-toolkit'), { recursive: true });
  await mkdir(path.join(project, '.agents', 'skills'), { recursive: true });
  await cp(path.join(second.root, 'skills', 'discovery-fixture'), path.join(project, '.agents', 'skills', 'discovery-fixture'), { recursive: true });
  const verification = runVerify(project);
  assert.equal(verification.status, 0, verification.stderr || JSON.stringify(verification.json));
  assert.equal(verification.json.installation.release, '0.0.0-test.1');
  assert.equal(JSON.parse(await readFile(path.join(project, '.learning-toolkit', 'release.json'), 'utf8')).release, '0.0.0-test.1');
  assert.ok((await readdir(project)).every((name) => !name.startsWith('.learning-toolkit-transaction-')));
});

test('preserves unmanaged skills and removes discoveries no longer in the package', async (t) => {
  const first = await createPackage(t);
  const second = await createPackage(t, '0.0.0-test.2');
  await rename(path.join(second.root, 'skills', 'discovery-fixture'), path.join(second.root, 'skills', 'replacement-fixture'));
  await writeRelease(second.root, '0.0.0-test.2', ['licenses/offline-fixture.txt'], ['replacement-fixture']);
  const project = path.join(first.parent, 'project');
  await mkdir(path.join(project, '.agents', 'skills', 'discovery-fixture'), { recursive: true });
  await writeFile(path.join(project, '.agents', 'skills', 'discovery-fixture', 'SKILL.md'), 'unmanaged\n');
  assert.equal(runInstall(first.root, project).status, 1);
  assert.equal(await readFile(path.join(project, '.agents', 'skills', 'discovery-fixture', 'SKILL.md'), 'utf8'), 'unmanaged\n');
  await rename(path.join(project, '.agents', 'skills', 'discovery-fixture'), path.join(project, '.agents', 'skills', 'unmanaged'));
  assert.equal(runInstall(first.root, project).status, 0);
  assert.equal(runInstall(second.root, project).status, 0);
  assert.equal(await readFile(path.join(project, '.agents', 'skills', 'unmanaged', 'SKILL.md'), 'utf8'), 'unmanaged\n');
  assert.deepEqual((await readdir(path.join(project, '.agents', 'skills'))).sort(), ['replacement-fixture', 'unmanaged']);
});

test('upgrades, rejects a corrupt rollback without changing the installation, and restores from the intact old package', async (t) => {
  const first = await createPackage(t);
  const second = await createPackage(t, '0.0.0-test.2');
  await writeFile(path.join(second.root, 'skills', 'discovery-fixture', 'references', 'contract.md'), '# Upgraded reference\n');
  await writeRelease(second.root, '0.0.0-test.2');
  const project = path.join(first.parent, 'project');
  await mkdir(project);
  assert.equal(runInstall(first.root, project).status, 0);
  const firstLock = await readFile(path.join(project, 'learning-toolkit.lock.json'), 'utf8');
  assert.equal(runInstall(first.root, project).status, 0);
  assert.equal(await readFile(path.join(project, 'learning-toolkit.lock.json'), 'utf8'), firstLock);
  assert.equal(runInstall(second.root, project).status, 0);
  const lockPath = path.join(project, 'learning-toolkit.lock.json');
  const upgradedLock = await readFile(lockPath, 'utf8');
  let lock = JSON.parse(upgradedLock);
  assert.equal(lock.previous.release, '0.0.0-test.1');
  assert.equal(lock.previous.lock_sha256, sha256(firstLock));
  assert.equal(await readFile(path.join(project, '.agents', 'skills', 'discovery-fixture', 'references', 'contract.md'), 'utf8'), '# Upgraded reference\n');
  const committed = path.join(project, '.learning-toolkit-transaction-committed');
  await mkdir(committed);
  await writeFile(path.join(committed, 'committed'), '');
  await cp(first.root, path.join(committed, 'toolkit-old'), { recursive: true });
  const afterCleanupInterruption = runVerify(project);
  assert.equal(afterCleanupInterruption.json.installation.release, '0.0.0-test.2');
  const oldReference = path.join(first.root, 'skills', 'discovery-fixture', 'references', 'contract.md');
  const originalReference = await readFile(oldReference);
  await writeFile(oldReference, 'corrupt rollback reference\n');
  const rejected = runInstall(first.root, project);
  assert.equal(rejected.status, 1, JSON.stringify(rejected.json));
  assert.equal(rejected.json.diagnostics[0].code, 'PACKAGE_HASH_MISMATCH');
  assert.equal(await readFile(lockPath, 'utf8'), upgradedLock);
  assert.equal(runVerify(project).status, 0);
  await writeFile(oldReference, originalReference);
  assert.equal(runInstall(first.root, project).status, 0);
  lock = JSON.parse(await readFile(lockPath, 'utf8'));
  assert.equal(lock.release, '0.0.0-test.1');
  assert.equal(lock.previous.release, '0.0.0-test.2');
  assert.equal(await readFile(path.join(project, '.agents', 'skills', 'discovery-fixture', 'references', 'contract.md'), 'utf8'), '# Complete reference\n');
  const offline = spawnSync(process.execPath, [path.join(project, '.learning-toolkit', 'bin', 'learning-toolkit.mjs')], {
    encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import=${pathToFileURL(path.resolve('tests/no-network.mjs')).href}` }
  });
  assert.equal(offline.status, 0, offline.stderr);
  assert.equal(offline.stdout, 'tool-offline-ok\n');
  const discoveredScript = spawnSync(process.execPath, [path.join(project, '.agents', 'skills', 'discovery-fixture', 'scripts', 'check.mjs')], {
    encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import=${pathToFileURL(path.resolve('tests/no-network.mjs')).href}` }
  });
  assert.equal(discoveredScript.status, 0, discoveredScript.stderr);
  assert.equal(discoveredScript.stdout, 'offline-ok\n');
});

test('runs the real installed Toolkit CLI offline with its vendored dependencies', async (t) => {
  const { parent, root } = await createPackage(t);
  for (const directory of ['bin', 'src', 'schemas', 'skills', 'spec']) await cp(directory, path.join(root, directory), { recursive: true });
  await cp('package.json', path.join(root, 'package.json'));
  await cp('package-lock.json', path.join(root, 'package-lock.json'));
  await rm(path.join(root, 'node_modules'), { recursive: true });
  await cp('node_modules', path.join(root, 'node_modules'), { recursive: true });
  await rm(path.join(root, 'node_modules', '.bin'), { recursive: true });
  const files = await filesUnder(root);
  const licenses = Object.keys(files).filter((name) => /(?:^|\/)(?:LICENSE|LICENCE|COPYING)(?:\.|$)/i.test(name));
  const skills = ['lesson-author', 'lesson-review', 'lesson-migrate'];
  const release = '0.1.0-alpha.1';
  await writeFile(path.join(root, 'skills', 'lesson-author', 'references', 'fixed-bytes.txt'), Buffer.from([255, 13, 10, 128]));
  await writeRelease(root, release, licenses, skills);
  const project = path.join(parent, 'project');
  await mkdir(project);
  await rename(path.join(root, 'node_modules', 'ajv'), path.join(parent, 'ajv'));
  await writeRelease(root, release, licenses, skills);
  assert.equal(runInstall(root, project).json.diagnostics[0].code, 'PACKAGE_FILE_MISSING');
  await rename(path.join(parent, 'ajv'), path.join(root, 'node_modules', 'ajv'));
  const required = 'src/package-tree.js';
  await rename(path.join(root, required), path.join(parent, 'package-tree.js'));
  await writeRelease(root, release, licenses, skills);
  assert.equal(runInstall(root, project).json.diagnostics[0].code, 'PACKAGE_FILE_MISSING');
  await rename(path.join(parent, 'package-tree.js'), path.join(root, required));
  await writeRelease(root, release, licenses, skills);
  const installed = runInstall(root, project);
  assert.equal(installed.status, 0, installed.stderr || JSON.stringify(installed.json));
  assert.equal(installed.json.installation.release, release);
  assert.equal(installed.json.installation.commit, 'ab'.repeat(32));
  assert.deepEqual(await readFile(path.join(project, '.agents', 'skills', 'lesson-author', 'references', 'fixed-bytes.txt')), Buffer.from([255, 13, 10, 128]));
  assert.deepEqual(
    await readFile(path.join(project, '.agents', 'skills', 'lesson-author', 'references', 'authoring.md')),
    await readFile(path.join(root, 'skills', 'lesson-author', 'references', 'authoring.md'))
  );
  assert.deepEqual(
    await readFile(path.join(project, '.agents', 'skills', 'lesson-review', 'references', 'reviewing.md')),
    await readFile(path.join(root, 'skills', 'lesson-review', 'references', 'reviewing.md'))
  );
  assert.deepEqual(
    await readFile(path.join(project, '.learning-toolkit', 'spec', 'lesson-source-v1.md')),
    await readFile(path.join(root, 'spec', 'lesson-source-v1.md'))
  );
  const input = path.join(parent, 'fragment.html');
  await writeFile(input, '<h2>Fixed lesson</h2>');
  const result = spawnSync(process.execPath, [path.join(project, '.learning-toolkit', 'bin', 'learning-toolkit.mjs'), 'migrate-html', '--root', parent, '--input', 'fragment.html'], {
    encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import=${pathToFileURL(path.resolve('tests/no-network.mjs')).href}` }
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.deepEqual(JSON.parse(result.stdout).fragments, [{ line: 1, column: 1, markdown: '## Fixed lesson' }]);
});

test('installs a complete pinned package into both toolkit and Codex discovery roots', async (t) => {
  const { parent, root } = await createPackage(t);
  const project = path.join(parent, 'project');
  await mkdir(project);
  const result = runInstall(root, project);
  assert.equal(result.status, 0, result.stderr || JSON.stringify(result.json));
  assert.deepEqual(result.json.diagnostics, []);
  for (const relative of ['SKILL.md', 'references/contract.md', 'scripts/check.mjs', 'assets/checklist.txt']) {
    assert.deepEqual(
      await readFile(path.join(project, '.agents', 'skills', 'discovery-fixture', relative)),
      await readFile(path.join(root, 'skills', 'discovery-fixture', relative))
    );
  }
  assert.deepEqual(await readFile(path.join(project, '.learning-toolkit', 'release.json')), await readFile(path.join(root, 'release.json')));
  const lock = JSON.parse(await readFile(path.join(project, 'learning-toolkit.lock.json'), 'utf8'));
  assert.equal(lock.release, '0.0.0-test.1');
  assert.equal(lock.previous, null);
  const operation = path.join(project, '.learning-toolkit-operation.lock');
  await writeFile(operation, String(process.pid));
  assert.equal(runVerify(project).status, 2);
  await rm(operation);
  assert.equal(runVerify(project).status, 0);
});
