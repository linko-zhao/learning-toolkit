import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseMarkdown } from '../dist/markdown.js';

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
