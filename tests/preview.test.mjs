import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, linkSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const entry = fileURLToPath(new URL('../dist/cli.js', import.meta.url));

function setup(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'learning test-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  cpSync(new URL('fixtures/gate-a/', import.meta.url), join(cwd, '课'), { recursive: true });
  function run(status, ...args) {
    const result = spawnSync(process.execPath, [entry, ...args, '--json'], { cwd, encoding: 'utf8' });
    assert.equal(result.status, status, result.stderr + result.stdout);
    assert.equal(result.stderr, '');
    const report = JSON.parse(result.stdout);
    assert.equal(report.success, status === 0);
    return report;
  }
  return { cwd, run, read: file => readFileSync(join(cwd, file), 'utf8') };
}

test('check leaves no files, build resolves both destinations from outside the package', t => {
  const { cwd, run, read } = setup(t);
  const input = '课/lesson.md';
  assert.deepEqual(run(0, 'check', input), { success: true, diagnostics: [] });
  assert.deepEqual(readdirSync(join(cwd, '课')), ['lesson.md', 'status.svg']);
  assert.equal(run(0, 'build', input).output, join(cwd, '课/lesson.html'));
  const html = read('课/lesson.html');
  assert.match(html, /<title>探索重试<\/title>/);
  assert.match(html, /src="status.svg"/);
  assert.equal(run(0, 'build', input, '--output', '另存.html').output, join(cwd, '另存.html'));
  assert.equal(read('另存.html'), html.replace('status.svg', '%E8%AF%BE/status.svg'));
});

test('content errors agree, are ordered and leave the previous result intact', t => {
  const { cwd, run, read } = setup(t);
  writeFileSync(join(cwd, 'doc.md'), '<div>\n\n![图](missing.png)\n\n[坏](%ZZ)');
  writeFileSync(join(cwd, 'doc.html'), 'previous');
  const report = run(1, 'check', 'doc.md');
  assert.deepEqual(report.diagnostics.map(d => [d.line, d.column, d.code]),
    [[1, 1, 'RAW_HTML'], [3, 1, 'INVALID_RESOURCE'], [5, 1, 'INVALID_ENCODING']]);
  assert.deepEqual(run(1, 'build', 'doc.md'), report);
  assert.equal(read('doc.html'), 'previous');
});

test('output cannot replace source or resources through aliases', t => {
  const { cwd, run, read } = setup(t);
  const input = '课/lesson.md';
  const image = '课/status.svg';
  const original = [read(input), read(image)];
  linkSync(join(cwd, image), join(cwd, 'hard'));
  symlinkSync(input, join(cwd, 'soft'));
  for (const path of [input, image, 'soft', 'hard', '课', 'absent/out.html']) {
    assert.equal(run(2, 'build', input, '-o', path).diagnostics[0].target, 'output');
  }
  assert.deepEqual([read(input), read(image)], original);
});

test('invalid combinations and missing inputs produce a single machine-readable error', t => {
  const { run } = setup(t);
  for (const args of [['check', 'a', '-o', 'x'], ['build', 'a', '--json'],
    ['build', 'a', '-o', 'x', '--output', 'y'], ['check'], ['build', 'a', '--mode', 'directory']]) {
    assert.equal(run(2, ...args).diagnostics[0].code, 'USAGE');
  }
  assert.equal(run(2, 'check', 'missing.md').diagnostics[0].target, 'input');
});

test('relative URLs follow the opened output path through a symlinked parent', t => {
  const { cwd, run, read } = setup(t);
  mkdirSync(join(cwd, 'real/deep'), { recursive: true });
  symlinkSync('real/deep', join(cwd, 'alias'), 'dir');
  run(0, 'build', '课/lesson.md', '-o', 'alias/out.html');
  assert.match(read('alias/out.html'), /src="\.\.\/%E8%AF%BE\/status.svg"/);
});
