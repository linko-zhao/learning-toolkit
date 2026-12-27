import assert from 'node:assert/strict';
import { execSync, spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { relative, sep } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ldsFiles } from '../dist/lds.js';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const entry = fileURLToPath(new URL('../' + pkg.bin['learning-toolkit'], import.meta.url));

function run(...args) {
  return spawnSync(process.execPath, [entry, ...args], { encoding: 'utf8', cwd: tmpdir() });
}

test('npm packs only the CLI runtime, pinned LDS and accompanying documents', () => {
  const cwd = fileURLToPath(new URL('../', import.meta.url));
  const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[''].version, pkg.version);
  assert.equal(pkg.license, 'SEE LICENSE IN LICENSE');
  assert.equal(lock.packages[''].license, pkg.license);
  assert.equal(pkg.private, true);
  assert.deepEqual(pkg.exports, {});
  assert.deepEqual(pkg.bin, { 'learning-toolkit': 'dist/cli.js' });
  const [pack] = JSON.parse(execSync('npm pack --dry-run --ignore-scripts --json', { cwd, encoding: 'utf8' }));
  assert.equal(pack.version, pkg.version);
  const modules = readdirSync(new URL('../src/', import.meta.url)).filter(name => name.endsWith('.ts'));
  assert.deepEqual(pack.files.map(file => file.path).sort(), [
    'package.json', 'README.md', 'LICENSE', 'NOTICE', 'docs/authoring.md', 'vendor/lds/LICENSE',
    ...modules.map(name => 'dist/' + name.replace(/\.ts$/, '.js')),
    ...ldsFiles.map(path => relative(cwd, path).split(sep).join('/')),
  ].sort());
});

test('the compiled npm entry works outside the checkout', () => {
  const version = run('--version');
  assert.equal(version.status, 0, version.stderr);
  assert.equal(version.stdout, pkg.version + '\n');
  assert.equal(version.stderr, '');
  const help = run('--help');
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /^Usage: learning-toolkit/);
  const lds = JSON.parse(readFileSync(new URL('../vendor/lds/vendor-lock.json', import.meta.url), 'utf8'));
  assert.ok(help.stdout.includes(`Learning Toolkit ${pkg.version} · LDS ${lds.version}`));
  assert.equal(help.stderr, '');
});

test('invalid invocations never report a successful conversion', () => {
  for (const args of [[], ['unknown'], ['--version', 'extra'], ['--help', 'extra']]) {
    const result = run(...args);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /^Usage:/);
  }
});
