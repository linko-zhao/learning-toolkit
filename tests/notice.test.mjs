import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, linkSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const source = readFileSync(new URL('../NOTICE', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const section = source.slice(source.indexOf('以下 MIT 文本'));

function setup(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'notice test-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const pkg = join(cwd, 'toolkit');
  for (const name of ['package.json', 'dist', 'vendor', 'NOTICE']) {
    cpSync(new URL('../' + name, import.meta.url), join(pkg, name), { recursive: true });
  }
  symlinkSync(new URL('../node_modules', import.meta.url), join(pkg, 'node_modules'), 'junction');
  writeFileSync(join(cwd, 'lesson.md'), '# 第一课');
  function run(status, command, ...args) {
    const result = spawnSync(process.execPath, [join(pkg, 'dist/cli.js'), command, 'lesson.md', '--json', ...args],
      { cwd, encoding: 'utf8' });
    assert.equal(result.status, status, result.stderr + result.stdout);
    assert.equal(result.stderr, '');
    const report = JSON.parse(result.stdout);
    assert.equal(report.success, !status);
    return report;
  }
  return { cwd, notice: join(pkg, 'NOTICE'), run };
}

test('both modes include only the packaged third-party section as one inert head comment', t => {
  const { cwd, notice, run } = setup(t);
  writeFileSync(join(cwd, 'NOTICE'), '--><script>course()</script>');
  const expected = `<!--\n${section}-->`;
  assert.ok(section.startsWith('以下 MIT 文本') && !section.includes('--'));
  for (const mode of ['single', 'directory']) {
    const output = join(cwd, mode);
    const index = mode === 'single' ? output : join(output, 'index.html');
    const check = run(0, 'check', '--mode', mode);
    const build = () => run(0, 'build', '--mode', mode, '-o', output);
    assert.equal(build().bytes, check.bytes);
    const html = readFileSync(index, 'utf8');
    assert.ok(html.includes(`</title>\n${expected}\n`));
    assert.equal(html.split('以下 MIT 文本').length, 2);
    assert.doesNotMatch(html, /<script|course\(\)/);
    assert.ok(!html.includes(cwd) && !html.includes(source.split('\n')[0]));
    writeFileSync(notice, source.replaceAll('\n', '\r\n'));
    build();
    assert.equal(readFileSync(index, 'utf8'), html);
  }
});

test('the package NOTICE is protected and missing or damaged text blocks conversion before replacement', t => {
  const { cwd, notice, run } = setup(t);
  const alias = join(cwd, 'alias');
  linkSync(notice, alias);
  for (const target of [notice, alias]) assert.equal(run(2, 'build', '-o', target).diagnostics[0].code, 'OUTPUT_ERROR');
  writeFileSync(join(cwd, 'NOTICE'), source);
  run(0, 'build');
  run(0, 'build', '--mode', 'directory', '-o', 'dir');
  const pages = ['lesson.html', 'dir/index.html', 'dir/.learning-toolkit.json'];
  const snapshot = () => pages.map(name => readFileSync(join(cwd, name)));
  const before = snapshot();
  writeFileSync(join(cwd, 'lesson.md'), '# Changed');
  rmSync(notice);
  for (const bad of [null, source.slice(0, -10), source + '--!><script>', source.replace('Pine Wu', 'Other')]) {
    if (bad !== null) writeFileSync(notice, bad);
    const check = run(2, 'check');
    assert.equal(check.diagnostics[0].code, 'CONVERSION_ERROR');
    assert.match(check.diagnostics[0].message, /NOTICE/);
    assert.ok(!JSON.stringify(check).includes(cwd));
    assert.deepEqual(run(2, 'build'), check);
    assert.deepEqual(run(2, 'build', '--mode', 'directory', '-o', 'dir'), check);
    assert.deepEqual(snapshot(), before);
  }
});
