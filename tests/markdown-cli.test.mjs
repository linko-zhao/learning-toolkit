import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../dist/cli.js', import.meta.url));

test('check and build agree on recoverable Markdown and broken fragments', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'markdown-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const input = join(cwd, '练习.md');
  const output = join(cwd, '练习.html');
  const source = [
    '---', 'title: 不要丢掉我', '# 论文', '### 1. 收尾', '# 后记', '',
    '<script>bad()</script>', '', '~~~', '<script>bad()</script>', '~~~',
    '', '> [!NOTE]', '> 正文', '', '---', '', '[跳转](#1-收尾)',
  ].join('\r\n');
  function run(command, status) {
    const result = spawnSync(process.execPath, [cli, command, '练习.md', '--json'], { cwd, encoding: 'utf8' });
    assert.equal(result.status, status, result.stdout + result.stderr);
    assert.equal(result.stderr, '');
    const report = JSON.parse(result.stdout);
    assert.equal(report.success, status === 0);
    return report.diagnostics;
  }

  writeFileSync(input, source);
  const warnings = run('check', 0);
  assert.deepEqual(readdirSync(cwd), ['练习.md']);
  assert.deepEqual(warnings.map(d => [d.severity, d.code, d.line]), [
    ['warning', 'INVALID_METADATA', 1], ['warning', 'SKIPPED_HEADING', 4],
    ['warning', 'EXTRA_H1', 5], ['warning', 'RAW_HTML', 7],
  ]);
  assert.deepEqual(run('build', 0), warnings);
  const page = readFileSync(output, 'utf8');
  assert.ok(page.includes('title: 不要丢掉我'));
  assert.ok(page.includes('<title>论文</title>'));
  assert.ok(page.includes('<h1 id="后记">后记</h1>'));
  assert.ok(page.includes('<h3 id="1-收尾">1. 收尾</h3>'));
  assert.ok(page.includes('<hr>'));
  assert.ok(page.includes('toolkit-alert-note'));
  assert.ok(!page.includes('<script>bad()'));

  writeFileSync(input, source + '\n[坏链接](#不存在)');
  const errors = run('check', 1);
  assert.deepEqual(run('build', 1), errors);
  assert.deepEqual(errors.slice(0, -1), warnings);
  const failed = errors.at(-1);
  assert.deepEqual([failed.code, failed.file, failed.line, failed.column], ['MISSING_FRAGMENT', '练习.md', 19, 1]);
  assert.equal(readFileSync(output, 'utf8'), page);
});
