import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toHtml } from 'hast-util-to-html';
import { test } from 'node:test';
import { convertMarkdown, parseMarkdown } from '../dist/markdown.js';

test('ordinary Markdown retains source positions and GFM structure', () => {
  const tree = parseMarkdown('# 测量\r\n\r\n| 时间 |\r\n| ---: |\r\n| 2 |\r\n\r\n- [x] ~~完成~~');
  const [heading, table, tasks] = tree.children;
  assert.equal(heading.children[0].value, '测量');
  assert.equal(table.type, 'table');
  assert.deepEqual(table.align, ['right']);
  assert.equal(table.position.start.line, 3);
  assert.equal(tasks.children[0].checked, true);
  const strike = tasks.children[0].children[0].children[0];
  assert.equal(strike.type, 'delete');
  assert.equal(strike.position.start.line, 7);
  assert.equal(strike.position.start.column, 7);
});

test('single tildes stay literal and reference definitions do not leak across documents', () => {
  const reference = '[示例][id]';
  const first = parseMarkdown(reference + '\n\n[id]: ./file.txt');
  assert.equal(first.children[0].children[0].type, 'linkReference');
  const second = parseMarkdown('~保留~ ' + reference);
  assert.equal(second.children[0].children[0].value, '~保留~ ' + reference);
});

test('raw HTML and fenced examples remain distinct, without parsing nested links as inputs', () => {
  const raw = '<script>throw Error()</script>';
  const example = '[本地](./missing.md)\n' + raw;
  const tree = parseMarkdown([raw, '', '```html', example, '```'].join('\n'));
  assert.deepEqual(tree.children.map(node => node.type), ['html', 'code']);
  assert.equal(tree.children[1].value, example);
});

test('gate A lesson exposes one positioned tree with ordered GFM cells and rewritable images', () => {
  const lesson = new URL('./fixtures/gate-a/lesson.md', import.meta.url);
  const page = convertMarkdown(readFileSync(lesson, 'utf8'), 'lesson.md');
  assert.deepEqual(page.diagnostics, []);
  assert.equal(page.title, '探索重试');
  assert.deepEqual(page.headings.map(h => [h.id, h.line]), [
    ['探索重试', 1], ['1-发送请求', 5], ['判断状态', 12],
  ]);
  assert.equal(page.codes[0].position.start.line, 14);
  assert.equal(page.codes[0].value, 'if (attempt < 3) retry();');
  const [image] = page.resources;
  assert.equal(image.line, 23);
  assert.equal(image.pathname, 'status.svg');
  image.node.properties.src = 'new.svg';
  const html = toHtml(page.tree).replaceAll('\n', '');
  assert.ok(html.includes('<h1 id="探索重试">探索重试</h1><p>先观察请求，再决定是否重试。</p>'));
  assert.ok(html.includes('<ul><li>记录时间</li><li>保存响应</li></ul>'));
  assert.ok(html.includes('<blockquote><p>每次请求都有成本。</p></blockquote>'));
  assert.ok(html.includes('<thead><tr><th>状态</th><th>动作</th></tr></thead>' +
    '<tbody><tr><td>成功</td><td>返回</td></tr><tr><td>超时</td><td>重试</td></tr></tbody>'));
  assert.ok(html.includes('<img src="new.svg" alt="状态图">'));
});

test('only top-level headings delimit inclusive sections and share one ID namespace', () => {
  const page = convertMarkdown([
    '## 失败恢复', '> ## 引用', '### 2. **Retry**  API！', '内容',
    '## 失败恢复', '## 失败恢复-1', '#### ！', '',
  ].join('\r\n'), '目录/试验.md');
  assert.equal(page.title, '试验.md');
  assert.deepEqual(page.sections.map(s => [s.id, s.line, s.endLine]), [
    ['失败恢复', 1, 4], ['2-retry-api', 3, 4], ['失败恢复-1', 5, 5],
    ['失败恢复-1-1', 6, 7], ['section', 7, 7],
  ]);
  assert.deepEqual(page.sections[1].path, ['失败恢复', '2. Retry  API！']);
  assert.deepEqual(page.sections[4].path, ['失败恢复-1', '！']);
  for (const heading of page.headings) assert.ok(toHtml(page.tree).includes('id="' + heading.id + '"'));
});

test('reference definitions resolve once per occurrence and retain source order', () => {
  const page = convertMarkdown([
    '[![图][a]][b]', '[文件][b]', '[外部](https://example.org) [内部](#%E5%86%85)',
    '## 内', '', '[a]: 图%23示.svg', '[b]: 文件%2520.js#片段', '[b]: ignored.js',
  ].join('\n'), 'a.md');
  assert.deepEqual(page.diagnostics, []);
  assert.deepEqual(page.resources.map(r => [r.kind, r.line, r.column, r.pathname, r.fragment]), [
    ['link', 1, 1, '文件%20.js', '片段'], ['image', 1, 2, '图#示.svg', undefined],
    ['link', 2, 1, '文件%20.js', '片段'],
  ]);
  assert.notEqual(page.resources[0].node, page.resources[2].node);
});

test('unsafe URLs and malformed escapes are diagnosed before URI normalization', () => {
  const page = convertMarkdown([
    '[点](javascript&#58;alert)', '![图][a]', '![图](//example.org/a)',
    '[点](abc%)', '[点](abc%FF)', '', '[a]: https://example.org/图.png',
  ].join('\n'), 'a.md');
  assert.deepEqual(page.resources, []);
  assert.deepEqual(page.diagnostics.map(d => [d.code, d.line, d.severity]), [
    ['UNSAFE_URL', 1, 'error'], ['UNSAFE_URL', 2, 'error'], ['UNSAFE_URL', 3, 'error'],
    ['INVALID_ENCODING', 4, 'error'], ['INVALID_ENCODING', 5, 'error'],
  ]);
  assert.doesNotMatch(toHtml(page.tree), /href=|src=/);
});

test('raw HTML becomes inert text and code keeps its own trailing whitespace', () => {
  const page = convertMarkdown('<script>bad()</script>\n\n> ~~~\n> a  \n> <b>\n> ~~~', 'a.md');
  assert.deepEqual(page.diagnostics.map(d => [d.code, d.line]), [['RAW_HTML', 1]]);
  assert.equal(page.codes[0].value, 'a  \n<b>');
  const html = toHtml(page.tree);
  assert.doesNotMatch(html, /<script>|<b>/);
  assert.ok(html.includes('<code>a  \n&#x3C;b></code>'));
});

test('only clear opening metadata maps are masked without moving source locations', () => {
  const source = '---\r\ntitle: 不采用\r\ntags: [一, 二]\r\n---\r\n# 论文\r\n\r\n![图](a.png)';
  const page = convertMarkdown(source, 'a.md');
  assert.equal(page.title, '论文');
  assert.equal(page.headings[0].line, 5);
  assert.equal(page.resources[0].line, 7);
  assert.equal(page.resources[0].node.position.start.offset, source.indexOf('!'));
  assert.doesNotMatch(toHtml(page.tree), /不采用|<hr/);
  for (const value of ['普通句子', 'title: [', 'title: 未闭合\n# 真实内容', '- 列表']) {
    assert.match(toHtml(convertMarkdown('---\n' + value + '\n---\n尾段', 'a.md').tree), /<hr>/);
  }
  const incomplete = convertMarkdown('---\ntitle: 标题\n# 论文\n\n---\n\n尾段', 'a.md');
  assert.equal(incomplete.title, '论文');
  assert.match(toHtml(incomplete.tree), /title: 标题/);
  assert.equal(incomplete.diagnostics[0].code, 'INVALID_METADATA');
});

test('alerts label five kinds and preserve nested and unrecognized content', () => {
  for (const type of ['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION']) {
    const html = toHtml(convertMarkdown('> [!' + type + ']\r\n> **例子**\r\n>\r\n> - 说明', 'a.md').tree);
    assert.ok(html.includes('toolkit-alert-' + type.toLowerCase()));
    assert.ok(html.includes('(' + type + ')</strong>'));
    assert.ok(html.includes('<strong>例子</strong>'));
    assert.ok(html.includes('<li>说明</li>'));
  }
  for (const marker of ['[!OTHER]', '\\[!NOTE]', '[!NOTE]**行内**', '[!TIP] 行内']) {
    const html = toHtml(convertMarkdown('> ' + marker + '\n> 正文', 'a.md').tree);
    assert.match(html, /<blockquote>\s*<p>\[!/);
    assert.doesNotMatch(html, /toolkit-alert/);
  }
});

test('GFM preserves list start and nesting, task state, cell alignment, autolinks and dollars', () => {
  const page = convertMarkdown([
    '3. abc', '   - [x] ~~完成~~', '   - [ ] 待办', '',
    '| L | C | R |', '| :-- | :-: | --: |', '|甲|乙|丙|', '',
    'www.example.com $x$ 和 $$y$$',
  ].join('\n'), 'a.md');
  const html = toHtml(page.tree);
  assert.match(html, /<ol start="3">\s*<li>abc\s*<ul/);
  assert.match(html, /<input type="checkbox" checked disabled> <del>完成<\/del>/);
  assert.match(html, /<input type="checkbox" disabled> 待办/);
  for (const tag of ['th', 'td']) {
    assert.deepEqual([...html.matchAll(new RegExp('<' + tag + ' align="(.*?)"', 'g'))].map(m => m[1]),
      ['left', 'center', 'right']);
  }
  assert.ok(html.includes('<a href="http://www.example.com">www.example.com</a> $x$ 和 $$y$$'));
  assert.deepEqual(page.resources, []);
});

test('footnote references and returns remain distinct from suffixes and heading IDs', () => {
  const page = convertMarkdown('## footnote-label\n甲[^例]乙[^例]丙[^例-2]\n\n[^例]: 内容\n[^例-2]: 单独', 'a.md');
  const html = toHtml(page.tree);
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  const refs = [...html.matchAll(/id="([^"]+)" data-footnote-ref/g)].map(m => m[1]);
  const returns = [...html.matchAll(/href="#([^"]+)" data-footnote-backref/g)].map(m => m[1]);
  assert.equal(refs.length, 3);
  assert.deepEqual(returns, refs);
  assert.match(html, /<section data-footnotes[\s\S]*内容[\s\S]*单独[\s\S]*<\/section>$/);
});

test('fragments match exact IDs after one decode and point to each original link', () => {
  const page = convertMarkdown([
    '[有效](#%E5%86%85-1) [引用][错]', '## 内', '## 内', '[坏](#%25E5)',
    '[乱码](#%ZZ)', '', '[错]: #内-2',
  ].join('\n'), 'a.md');
  assert.deepEqual(page.diagnostics.map(d => [d.code, d.line, d.column]), [
    ['MISSING_FRAGMENT', 1, 20], ['MISSING_FRAGMENT', 4, 1], ['INVALID_ENCODING', 5, 1],
  ]);
  assert.match(page.diagnostics[1].message, /%E5/);
});
