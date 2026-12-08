import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { access, cp, copyFile, lstat, mkdir, mkdtemp, open, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { diagnostic } from './diagnostics.js';

const TEXT_FILE = /\.(?:css|html|js|json|md|mjs|svg|txt|yaml|yml)$/i;
const TOOLKIT = '.learning-toolkit';
const DISCOVERY = '.agents';
const LOCK = 'learning-toolkit.lock.json';

function sha256(content) {
  return createHash('sha256').update(content).digest('hex');
}

function safeRelative(reference) {
  return typeof reference === 'string' && reference && !reference.includes('\\') && !reference.includes('\0') &&
    !path.posix.isAbsolute(reference) && path.posix.normalize(reference) === reference && !reference.split('/').includes('..');
}

async function exists(target) {
  try { await access(target, constants.F_OK); return true; } catch { return false; }
}

function validSkills(skills) {
  return Array.isArray(skills) && skills.length > 0 && new Set(skills).size === skills.length && skills.every((name) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name));
}

async function tree(root) {
  const files = new Map();
  async function visit(directory, relative = '') {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const name = relative ? `${relative}/${entry.name}` : entry.name;
      if (!safeRelative(name)) throw new Error(`Unsafe package path: ${name}`);
      const absolute = path.join(directory, entry.name);
      if (entry.isSymbolicLink()) throw new Error(`PACKAGE_SYMLINK: ${name}`);
      if (entry.isDirectory()) await visit(absolute, name);
      else if (entry.isFile()) files.set(name, await readFile(absolute));
      else throw new Error(`Unsupported package entry: ${name}`);
    }
  }
  if (await exists(root)) await visit(root);
  return files;
}

function treeDigest(files, prefix = '') {
  const hash = createHash('sha256');
  for (const name of [...files.keys()].sort()) {
    const original = files.get(name);
    const content = TEXT_FILE.test(name) ? Buffer.from(original.toString('utf8').replaceAll('\r\n', '\n')) : original;
    hash.update(`${prefix}${name}\0${content.length}\0`);
    hash.update(content);
  }
  return hash.digest('hex');
}

async function readManifest(packageRoot) {
  const manifest = JSON.parse(await readFile(path.join(packageRoot, 'release.json'), 'utf8'));
  if (manifest.manifest_version !== '1.0') throw new Error('PACKAGE_VERSION_UNSUPPORTED');
  if (!/^0\.0\.0-test\.\d+$/.test(manifest.release) || typeof manifest.tag !== 'string' ||
      !/^[a-f0-9]{40}$/.test(manifest.commit) || typeof manifest.source !== 'string' ||
      manifest.compatibility?.node !== '>=22' || manifest.compatibility.source !== '1.0' || manifest.compatibility.profile !== '1.0') {
    throw new Error('PACKAGE_VERSION_UNSUPPORTED');
  }
  if (Number(process.versions.node.split('.')[0]) < 22) throw new Error('NODE_VERSION_UNSUPPORTED');
  if (!validSkills(manifest.skills)) throw new Error('PACKAGE_MANIFEST_INVALID');
  const files = await tree(packageRoot);
  files.delete('release.json');
  const listed = Object.keys(manifest.files ?? {});
  if (listed.length !== files.size || listed.some((name) => !safeRelative(name) || !files.has(name))) throw new Error('PACKAGE_FILE_MISSING');
  for (const [name, expected] of Object.entries(manifest.files)) {
    if (sha256(files.get(name)) !== expected) throw new Error('PACKAGE_HASH_MISMATCH');
  }
  for (const skill of manifest.skills) {
    if (!files.has(`skills/${skill}/SKILL.md`)) throw new Error('PACKAGE_FILE_MISSING');
  }
  const required = ['bin/learning-toolkit.mjs', 'src/cli.js', 'package.json', 'package-lock.json', 'schemas/lesson-source.schema.json', 'schemas/project-profile.schema.json'];
  if (required.some((name) => !files.has(name)) || !Array.isArray(manifest.licenses) || !manifest.licenses.length || manifest.licenses.some((name) => !safeRelative(name) || !files.has(name))) {
    throw new Error('PACKAGE_FILE_MISSING');
  }
  let locked;
  try { locked = JSON.parse(files.get('package-lock.json').toString('utf8')); } catch { throw new Error('PACKAGE_MANIFEST_INVALID'); }
  for (const [name, metadata] of Object.entries(locked.packages ?? {})) {
    if (!name.startsWith('node_modules/') || metadata.dev) continue;
    if (metadata.link || !files.has(`${name}/package.json`)) throw new Error('PACKAGE_FILE_MISSING');
  }
  if (treeDigest(files) !== manifest.package_sha256) throw new Error('PACKAGE_HASH_MISMATCH');
  return { manifest, files };
}

function problem(code, file, message) {
  return diagnostic(code, file, message, { hint: 'Restore the pinned package explicitly; local edits are never overwritten.' });
}

async function verifyLock(project, lock) {
  const diagnostics = [];
  for (const [name, expected] of Object.entries(lock.files)) {
    const absolute = path.join(project, TOOLKIT, name);
    try {
      if ((await lstat(absolute)).isSymbolicLink() || sha256(await readFile(absolute)) !== expected) diagnostics.push(problem('INSTALL_MODIFIED', `${TOOLKIT}/${name}`, `Modified installed file: ${name}`));
    } catch { diagnostics.push(problem('INSTALL_MISSING', `${TOOLKIT}/${name}`, `Missing installed file: ${name}`)); }
  }
  const toolkitFiles = await tree(path.join(project, TOOLKIT));
  let installed;
  if (!toolkitFiles.has('release.json')) diagnostics.push(problem('INSTALL_MISSING', `${TOOLKIT}/release.json`, 'Missing installed release manifest.'));
  else {
    if (sha256(toolkitFiles.get('release.json')) !== lock.manifest_sha256) diagnostics.push(problem('INSTALL_MODIFIED', `${TOOLKIT}/release.json`, 'Modified installed release manifest.'));
    try {
      installed = JSON.parse(toolkitFiles.get('release.json').toString('utf8'));
      if (!validSkills(installed.skills) || JSON.stringify([...installed.skills].sort()) !== JSON.stringify([...lock.skills].sort())) {
        diagnostics.push(problem('INSTALL_MODIFIED', LOCK, 'Lock skills do not match the installed manifest.'));
      }
      for (const field of ['manifest_version', 'release', 'tag', 'commit', 'source', 'package_sha256']) {
        if (installed[field] !== lock[field]) diagnostics.push(problem('INSTALL_MODIFIED', LOCK, `Lock ${field} does not match the installed manifest.`));
      }
    } catch { diagnostics.push(problem('INSTALL_MODIFIED', `${TOOLKIT}/release.json`, 'Invalid installed release manifest.')); }
  }
  toolkitFiles.delete('release.json');
  for (const name of toolkitFiles.keys()) if (!lock.files[name]) diagnostics.push(problem('INSTALL_MODIFIED', `${TOOLKIT}/${name}`, `Unexpected installed file: ${name}`));
  for (const skill of validSkills(installed?.skills) ? installed.skills : lock.skills) {
    const relative = `.agents/skills/${skill}`;
    const files = await tree(path.join(project, relative));
    const expected = new Map([...Object.entries(lock.files).filter(([name]) => name.startsWith(`skills/${skill}/`))].map(([name, hash]) => [name.slice(`skills/${skill}/`.length), hash]));
    for (const [name, hash] of expected) {
      if (!files.has(name)) diagnostics.push(problem('INSTALL_MISSING', `${relative}/${name}`, `Missing discovered file: ${name}`));
      else if (sha256(files.get(name)) !== hash) diagnostics.push(problem('INSTALL_MODIFIED', `${relative}/${name}`, `Modified discovered file: ${name}`));
    }
    for (const name of files.keys()) if (!expected.has(name)) diagnostics.push(problem('INSTALL_MODIFIED', `${relative}/${name}`, `Unexpected discovered file: ${name}`));
  }
  return diagnostics;
}

async function currentState(project) {
  if (!await exists(path.join(project, LOCK))) return { lock: null, diagnostics: [] };
  const raw = await readFile(path.join(project, LOCK), 'utf8');
  const lock = JSON.parse(raw);
  if (!lock.files || typeof lock.files !== 'object' || Array.isArray(lock.files) ||
      Object.keys(lock.files).some((name) => !safeRelative(name)) || !validSkills(lock.skills)) {
    return { lock, raw, diagnostics: [problem('INSTALL_MODIFIED', LOCK, 'Lock contains invalid paths or Skill names.')] };
  }
  return { lock, raw, diagnostics: await verifyLock(project, lock) };
}

async function restore(target, backup, existed) {
  if (await exists(backup)) {
    await rm(target, { recursive: true, force: true });
    await rename(backup, target);
  } else if (!existed) {
    await rm(target, { recursive: true, force: true });
  }
}

async function acquireOperation(project) {
  const lockPath = path.join(project, '.learning-toolkit-operation.lock');
  for (;;) {
    try {
      const handle = await open(lockPath, 'wx');
      await handle.writeFile(String(process.pid));
      await handle.close();
      return lockPath;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const owner = await readFile(lockPath, 'utf8').catch(() => '');
      if (/^\d+$/.test(owner)) {
        try { process.kill(Number(owner), 0); throw new Error('INSTALL_IN_PROGRESS'); } catch (error) {
          if (error.message === 'INSTALL_IN_PROGRESS') throw error;
        }
      } else if (Date.now() - (await stat(lockPath)).mtimeMs < 60_000) {
        throw new Error('INSTALL_IN_PROGRESS');
      }
      await rm(lockPath, { force: true });
    }
  }
}

async function recoverTransactions(project) {
  for (const entry of await readdir(project, { withFileTypes: true })) {
    if (!entry.isDirectory() || !entry.name.startsWith('.learning-toolkit-transaction-')) continue;
    const parent = path.join(project, entry.name);
    if (await exists(path.join(parent, 'committed'))) {
      await rm(parent, { recursive: true, force: true });
      continue;
    }
    const journalPath = path.join(parent, 'journal.json');
    if (!await exists(journalPath)) {
      await rm(parent, { recursive: true, force: true });
      continue;
    }
    const journal = JSON.parse(await readFile(journalPath, 'utf8'));
    if (journal.pid) {
      try { process.kill(journal.pid, 0); continue; } catch { /* Interrupted process: recover below. */ }
    }
    for (const [targetName, backupName, existed] of [
      [TOOLKIT, 'toolkit-old', journal.hadToolkit],
      [DISCOVERY, 'agents-old', journal.hadAgents],
      [LOCK, 'lock-old', journal.hadLock]
    ]) {
      const target = path.join(project, targetName);
      const backup = path.join(parent, backupName);
      if (await exists(backup)) await restore(target, backup, true);
      else if (!existed) await rm(target, { recursive: true, force: true });
    }
    await rm(parent, { recursive: true, force: true });
  }
}

async function installUnlocked({ packageRoot, project }) {
  let validated;
  try { validated = await readManifest(packageRoot); }
  catch (error) {
    if (error.message.startsWith('PACKAGE_SYMLINK')) return { diagnostics: [problem('PACKAGE_SYMLINK', 'release.json', error.message)] };
    if (['PACKAGE_VERSION_UNSUPPORTED', 'PACKAGE_MANIFEST_INVALID', 'PACKAGE_FILE_MISSING', 'PACKAGE_HASH_MISMATCH', 'NODE_VERSION_UNSUPPORTED'].includes(error.message)) {
      return { diagnostics: [problem(error.message, 'release.json', error.message)] };
    }
    throw error;
  }
  const current = await currentState(project);
  if (current.diagnostics.length) return { diagnostics: current.diagnostics };
  if (!current.lock && await exists(path.join(project, TOOLKIT))) {
    return { diagnostics: [problem('INSTALL_MISSING', LOCK, 'An installed toolkit exists without a valid lock.')] };
  }
  let { manifest } = validated;
  const agents = path.join(project, DISCOVERY);
  if (await exists(agents)) {
    try {
      if ((await lstat(agents)).isSymbolicLink()) throw new Error('linked root');
      await tree(agents);
    } catch {
      return { diagnostics: [problem('INSTALL_MODIFIED', DISCOVERY, 'Discovery tree contains symbolic links; resolve them explicitly.')] };
    }
  }
  for (const skill of manifest.skills) {
    if (!current.lock?.skills.includes(skill) && await exists(path.join(agents, 'skills', skill))) {
      return { diagnostics: [problem('INSTALL_MODIFIED', `${DISCOVERY}/skills/${skill}`, 'An unmanaged Skill already uses this name.')] };
    }
  }
  const parent = await mkdtemp(path.join(project, '.learning-toolkit-transaction-'));
  const toolkitStage = path.join(parent, 'toolkit');
  const agentsStage = path.join(parent, 'agents');
  const toolkitBackup = path.join(parent, 'toolkit-old');
  const agentsBackup = path.join(parent, 'agents-old');
  const lockBackup = path.join(parent, 'lock-old');
  const toolkit = path.join(project, TOOLKIT);
  const lockPath = path.join(project, LOCK);
  const hadToolkit = await exists(toolkit);
  const hadAgents = await exists(agents);
  const hadLock = await exists(lockPath);
  try {
    await cp(packageRoot, toolkitStage, { recursive: true });
    const staged = await readManifest(toolkitStage);
    const manifestSha256 = sha256(await readFile(path.join(toolkitStage, 'release.json')));
    manifest = staged.manifest;
    for (const skill of manifest.skills) {
      if (!current.lock?.skills.includes(skill) && await exists(path.join(agents, 'skills', skill))) {
        return { diagnostics: [problem('INSTALL_MODIFIED', `${DISCOVERY}/skills/${skill}`, 'An unmanaged Skill already uses this name.')] };
      }
    }
    if (hadAgents) await cp(agents, agentsStage, { recursive: true });
    else await mkdir(agentsStage);
    for (const skill of new Set([...(current.lock?.skills ?? []), ...manifest.skills])) {
      const destination = path.join(agentsStage, 'skills', skill);
      await rm(destination, { recursive: true, force: true });
      if (manifest.skills.includes(skill)) await cp(path.join(toolkitStage, 'skills', skill), destination, { recursive: true });
    }
    if (hadLock) {
      await copyFile(lockPath, `${lockBackup}-tmp`);
      await rename(`${lockBackup}-tmp`, lockBackup);
    }
    const journalStage = path.join(parent, 'journal-tmp');
    await writeFile(journalStage, JSON.stringify({ pid: process.pid, hadToolkit, hadAgents, hadLock }));
    await rename(journalStage, path.join(parent, 'journal.json'));
    if (hadToolkit) await rename(toolkit, toolkitBackup);
    if (hadAgents) await rename(agents, agentsBackup);
    await rename(toolkitStage, toolkit);
    await rename(agentsStage, agents);
    const sameRelease = current.lock && ['release', 'commit', 'package_sha256'].every((field) => current.lock[field] === manifest[field]);
    const previous = current.lock && !sameRelease
      ? { release: current.lock.release, commit: current.lock.commit, package_sha256: current.lock.package_sha256, lock_sha256: sha256(current.raw) }
      : current.lock?.previous ?? null;
    const skill_sha256 = Object.fromEntries(manifest.skills.map((skill) => [skill, treeDigest(new Map([...staged.files].filter(([name]) => name.startsWith(`skills/${skill}/`)).map(([name, content]) => [name.slice(`skills/${skill}/`.length), content])))]));
    const lock = { lock_version: '1.0', ...manifest, manifest_sha256: manifestSha256, skill_sha256, install_target: TOOLKIT, discovery_target: `${DISCOVERY}/skills`, previous };
    const lockStage = path.join(parent, 'lock');
    await writeFile(lockStage, `${JSON.stringify(lock, null, 2)}\n`);
    await rename(lockStage, lockPath);
    await writeFile(path.join(parent, 'committed'), '');
  } catch (error) {
    await restore(toolkit, toolkitBackup, hadToolkit);
    await restore(agents, agentsBackup, hadAgents);
    await restore(lockPath, lockBackup, hadLock);
    throw error;
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
  return { diagnostics: [], installation: { release: manifest.release, commit: manifest.commit, package_sha256: manifest.package_sha256 } };
}

export async function install(options) {
  const operation = await acquireOperation(options.project);
  try {
    await recoverTransactions(options.project);
    return await installUnlocked(options);
  } finally {
    await rm(operation, { force: true });
  }
}

async function verifyUnlocked({ project }) {
  const current = await currentState(project);
  if (!current.lock) return { diagnostics: [problem('INSTALL_MISSING', LOCK, 'No Toolkit installation lock exists.')] };
  return { diagnostics: current.diagnostics, installation: { release: current.lock.release, commit: current.lock.commit, package_sha256: current.lock.package_sha256 } };
}

export async function verifyInstalled(options) {
  const operation = await acquireOperation(options.project);
  try {
    await recoverTransactions(options.project);
    return await verifyUnlocked(options);
  } finally {
    await rm(operation, { force: true });
  }
}
