import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { loadLds } from '../dist/lds.js';

test('the pinned shell uses local styles and the original script', () => {
  const { css, js } = loadLds();
  assert.doesNotMatch(css, /@import|url\s*\(|<\/style/i);
  assert.equal(js, readFileSync(new URL('../vendor/lds/runtime/page-shell.js', import.meta.url), 'utf8'));
});

test('lock or runtime drift blocks check and build before replacing a previous preview', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'lds-test-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const name of ['package.json', 'dist', 'vendor', 'NOTICE']) {
    cpSync(new URL('../' + name, import.meta.url), join(cwd, name), { recursive: true });
  }
  symlinkSync(new URL('../node_modules', import.meta.url), join(cwd, 'node_modules'), 'junction');
  writeFileSync(join(cwd, 'a.md'), '# 文档');
  writeFileSync(join(cwd, 'a.html'), 'previous');
  for (const name of ['vendor-lock.json', 'runtime/page-shell.js']) {
    const path = join(cwd, 'vendor/lds', name);
    const original = readFileSync(path);
    const overwrite = spawnSync(process.execPath,
      ['dist/cli.js', 'build', 'a.md', '-o', path, '--json'], { cwd, encoding: 'utf8' });
    assert.equal(overwrite.status, 2, overwrite.stderr);
    assert.equal(JSON.parse(overwrite.stdout).diagnostics[0].target, 'output');
    assert.deepEqual(readFileSync(path), original);
    writeFileSync(path, '{}');
    for (const command of ['build', 'check']) {
      const result = spawnSync(process.execPath, ['dist/cli.js', command, 'a.md', '--json'], { cwd, encoding: 'utf8' });
      assert.equal(result.status, 2, result.stderr);
      assert.match(JSON.parse(result.stdout).diagnostics[0].message, /LDS/);
      assert.equal(readFileSync(join(cwd, 'a.html'), 'utf8'), 'previous');
    }
    writeFileSync(path, original);
  }
});
