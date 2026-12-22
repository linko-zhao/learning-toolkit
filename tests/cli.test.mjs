import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const entry = fileURLToPath(new URL('../' + pkg.bin['learning-toolkit'], import.meta.url));

function run(...args) {
  return spawnSync(process.execPath, [entry, ...args], { encoding: 'utf8', cwd: tmpdir() });
}

test('the compiled npm entry works outside the checkout', () => {
  const version = run('--version');
  assert.equal(version.status, 0, version.stderr);
  assert.equal(version.stdout.trim(), pkg.version);
  assert.equal(version.stderr, '');
  const help = run('--help');
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /^Usage: learning-toolkit/);
});

test('invalid invocations never report a successful conversion', () => {
  for (const args of [[], ['unknown'], ['--version', 'extra'], ['--help', 'extra']]) {
    const result = run(...args);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /^Usage:/);
  }
});
