import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

async function prepare(t, html) {
  const root = await mkdtemp(path.join(tmpdir(), 'learning-migrate-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const file = path.join(root, 'lesson.html');
  await writeFile(file, html);
  return { root, file };
}

function convert(file, root = path.dirname(file)) {
  const run = spawnSync(process.execPath, ['--import', './tests/no-network.mjs', 'bin/learning-toolkit.mjs', 'migrate-html', '--root', root, '--input', path.relative(root, file)], { encoding: 'utf8', timeout: 3000 });
  return { status: run.status, report: JSON.parse(run.stdout) };
}

test('deterministically converts inert fragments without changing source bytes', async (t) => {
  const html = '<H2>原编号 02A</H2>\n<p>保留 <em>队列</em> &lt;10 &amp; 不改事实。</p>\n';
  const { root, file } = await prepare(t, html);
  const result = convert(file);
  assert.deepEqual(result, {
    status: 0,
    report: {
      sha256: createHash('sha256').update(html).digest('hex'),
      fragments: [
        { line: 1, column: 1, markdown: '## 原编号 02A' },
        { line: 2, column: 1, markdown: '保留 *队列* \\<10 \\& 不改事实。' }
      ],
      diagnostics: []
    }
  });
  assert.deepEqual(convert(file), result);
  assert.equal(await readFile(file, 'utf8'), html);
  assert.deepEqual(await readdir(root), ['lesson.html']);
});

test('blocks script, interactive elements, resource links and parser repairs rather than silently dropping them', async (t) => {
  const html = '<p>原始结论</p>\n<button onclick="run()">实验</button>\n<a href="model.js">附件</a>\n<script>throw Error("executed")</script>\n<p>静默</span>丢失</p>';
  const { root, file } = await prepare(t, html);
  const { status, report } = convert(file);
  assert.equal(status, 1);
  assert.deepEqual(report.fragments, [{ line: 1, column: 1, markdown: '原始结论' }]);
  for (const line of [2, 3, 4, 5]) {
    assert.ok(report.diagnostics.some((item) => item.code === 'HTML_MIGRATION_BLOCKED' && item.line === line), `missing diagnostic for line ${line}`);
  }
  assert.equal(await readFile(file, 'utf8'), html);
  assert.deepEqual(await readdir(root), ['lesson.html']);
});

test('rejects oversized or invalid UTF-8 inputs', async (t) => {
  for (const input of [Buffer.alloc(5 * 1024 * 1024 + 1), Buffer.from([0xff])]) {
    const { file } = await prepare(t, input);
    const { status, report } = convert(file);
    assert.equal(status, 1);
    assert.equal(report.diagnostics[0].code, 'HTML_MIGRATION_BLOCKED');
    assert.equal(report.fragments, undefined);
  }
});

test('rejects lexical and symlink escapes from the authorized input directory', async (t) => {
  const input = await prepare(t, '<p>Private</p>');
  const authorized = await prepare(t, '<p>Allowed</p>');
  const link = path.join(authorized.root, 'link.html');
  await symlink(input.file, link);
  for (const file of [input.file, link]) {
    const { status, report } = convert(file, authorized.root);
    assert.equal(status, 1);
    assert.match(report.diagnostics[0].message, /authorized input root/);
    assert.equal(report.fragments, undefined);
  }
});

test('locates skipped tokens and blocks text that gains automatic links', async (t) => {
  const { file } = await prepare(t, '<p>ok</p></span>\n<p>user@example.com</p>');
  const { status, report } = convert(file);
  assert.equal(status, 1);
  assert.deepEqual(report.fragments, [{ line: 1, column: 1, markdown: 'ok' }]);
  assert.ok(report.diagnostics.some(({ line, column }) => line === 1 && column === 10));
  assert.ok(report.diagnostics.some(({ line, column }) => line === 2 && column === 1));
});

test('does not emit text from a region with an HTML parse error', async (t) => {
  const { file } = await prepare(t, '<p>Clean</p>\n<p>Value &#0;</p>\n<p>Also clean</p>');
  const { status, report } = convert(file);
  assert.equal(status, 1);
  assert.deepEqual(report.fragments.map(({ markdown }) => markdown), ['Clean', 'Also clean']);
  assert.ok(report.diagnostics.some(({ line, message }) => line === 2 && message === 'null-character-reference'));
});

test('rejects a named pipe without waiting for a writer', { skip: process.platform === 'win32' }, async (t) => {
  const { root } = await prepare(t, '');
  const pipe = path.join(root, 'pipe.html');
  assert.equal(spawnSync('mkfifo', [pipe]).status, 0);
  const { status, report } = convert(pipe);
  assert.equal(status, 1);
  assert.match(report.diagnostics[0].message, /regular HTML file/);
});
