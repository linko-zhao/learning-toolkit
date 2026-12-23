import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { preview } from '../dist/preview.js';

const lesson = [
  '# 课程', '## **练习**', '[原件][a]', '### 答案', '#### 复算', '详情',
  '## 对照', '### 答案', '[再读][a] [^1]', '', '[a]: ./读%20数.js', '', '[^1]: [脚注][a]',
].join('\n');

function sample(t, source = lesson) {
  const root = mkdtempSync(join(tmpdir(), 'bindings-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const file = join(root, 'unit', 'lesson.md');
  const render = join(root, 'unit', 'render.json');
  const output = join(root, 'lesson.html');
  mkdirSync(join(root, 'unit'));
  writeFileSync(file, source);
  writeFileSync(join(root, 'unit', '读 数.js'), 'const count = 2;\r\n');
  writeFileSync(join(root, 'unit', 'other.js'), 'x');
  writeFileSync(join(root, 'render.json'), '{bad');
  writeFileSync(render, '{bad');
  async function run(config, command = 'build') {
    if (config !== undefined) writeFileSync(render, typeof config === 'string' ? config : JSON.stringify(config));
    return preview({ command, file, output, render: config !== undefined ? render : undefined });
  }
  return { run, render, read: () => readFileSync(output, 'utf8') };
}

test('explicit enhancements keep reference links in their use sections and footnotes outside the last collapse', async t => {
  const { run, read } = sample(t);
  assert.equal((await run()).exit, 0);
  assert.doesNotMatch(read(), /ltk-preview|ltk-section/);
  const config = {
    collapse: [{ section: ['练习'] }, { section: ['练习', '答案'] }, { section: ['对照'] }],
    preview: [{ resource: './读 数.js', section: ['对照', '答案'] }],
  };
  assert.deepEqual((await run(config)).diagnostics, []);
  const html = read().split('<article')[1].split('</article>')[0];
  assert.match(html, /<summary>练习<\/summary>.*<summary>答案<\/summary>.*<h4 id="复算">复算<\/h4>.*详情.*<\/details>.*<\/details>.*<summary>对照<\/summary>/s);
  assert.match(html, /<h3 id="答案-1">.*再读.*<summary>读 数.js · js · 1 行<\/summary>.*<span class="line"><span style=.*<\/details>.*<\/details>.*data-footnotes.*脚注/s);
  assert.equal(html.match(/download="读 数.js"/g).length, 3);
  assert.equal(html.match(/class="line"/g).length, 1);
  assert.equal((await run()).exit, 0);
  assert.doesNotMatch(read(), /ltk-preview|ltk-section/);
});

test('strict explicit config diagnostics locate invalid input, keys, fields and targets without replacing output', async t => {
  const { run, render, read } = sample(t);
  await run();
  const original = read();
  for (const fragment of [
    '"collapse": [],', '"collapse": [', '"collapse": [], "collapse": []', '"plugin": []',
    '"preview": [{"resource":"读 数.js","resource":"x"}]', '"preview": [{"resource":"x","extra":1}]',
    '"workbench": [{"section":["对照"]}]', '"collapse": [{"section":[]}]',
  ]) {
    const config = '{\r\n' + fragment + '}';
    const result = await run(config);
    assert.equal(result.exit, 1, fragment);
    const [error] = result.diagnostics;
    assert.equal(error.code, 'INVALID_CONFIG');
    assert.equal(error.file, render);
    assert.equal(error.line, 2);
    assert.ok(error.column > 0);
    assert.deepEqual((await run(config, 'check')).diagnostics, result.diagnostics);
    assert.equal(read(), original);
  }
});

test('ambiguous, conflicting and missing selectors identify candidates and both config targets', async t => {
  const { run } = sample(t);
  const resource = '读 数.js';
  const section = ['练习'];
  for (const [config, code, message] of [
    [{ collapse: [{ section: ['答案'] }] }, 'AMBIGUOUS_TARGET', /:4:1.*:8:1/],
    [{ collapse: [{ section: ['答案', '复算'] }] }, 'MISSING_TARGET', /collapse/],
    [{ preview: [{ resource }] }, 'AMBIGUOUS_TARGET', /:3:1.*:9:1.*:13:/],
    [{ preview: [{ resource: 'other.js' }] }, 'MISSING_TARGET', /preview/],
    [{ preview: [{ resource, section }, { resource: './读 数.js', section }] }, 'BINDING_CONFLICT', /preview\[1\].*preview\[0\]/],
    [{ collapse: [{ section }], workbench: [{ section, script: 'x' }] }, 'BINDING_CONFLICT', /workbench.*collapse/],
    [{ preview: [{ resource, section }], workbench: [{ section, resource, script: 'x' }] }, 'BINDING_CONFLICT', /workbench.*preview/],
  ]) {
    const result = await run(config);
    assert.equal(result.exit, 1);
    assert.equal(result.diagnostics[0].code, code);
    assert.match(result.diagnostics[0].message, message);
  }
});

test('same-chapter references remain ambiguous with a definition before the chapter', async t => {
  const { run } = sample(t, '[a]: 读%20数.js\n\n## A\n[1][a] [2][a]');
  const result = await run({ preview: [{ resource: '读 数.js', section: ['A'] }] });
  assert.equal(result.exit, 1);
  assert.match(result.diagnostics[0].message, /:4:1.*:4:8/);
});

test('binary previews fail without damaging the ordinary attachment', async t => {
  const { run, render } = sample(t);
  writeFileSync(join(render, '..', '读 数.js'), Buffer.from([0, 255]));
  assert.equal((await run()).exit, 0);
  const result = await run({ preview: [{ resource: '读 数.js', section: ['练习'] }] });
  assert.equal(result.diagnostics[0].code, 'INVALID_PREVIEW');
});
