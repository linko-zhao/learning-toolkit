import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toHtml } from 'hast-util-to-html';
import { highlightCode } from '../dist/highlight.js';
import { convertMarkdown } from '../dist/markdown.js';

async function render(markdown) {
  const { tree } = convertMarkdown(markdown, 'a.md');
  await highlightCode(tree);
  return tree;
}

function text(node) {
  return node.type === 'text' ? node.value : node.children.map(text).join('');
}

test('Shiki provides both themes without altering code even across repeated languages', async () => {
  const examples = [
    ['Go', '\t// 中文\n\nfunc main() {}  \n'],
    ['rust', 'fn main() { println!("你好"); }'],
    ['sql', "SELECT '<b>' FROM t;"],
    ['bash', 'echo "$USER"'],
    ['json', '{"键":"中文"}'],
    ['go', ''],
  ];
  const tree = await render(examples.map(([lang, value]) => '~~~' + lang + '\n' + value + '\n~~~').join('\n\n'));
  const blocks = tree.children.filter(node => node.type === 'element');
  assert.equal(blocks.length, examples.length);
  blocks.forEach((block, i) => {
    const [label, value] = examples[i];
    const [tools, pre] = block.children;
    assert.equal(text(tools), label);
    assert.equal(text(pre), value);
    assert.match(pre.properties.style, /--shiki-dark-bg:/);
    if (value) assert.match(toHtml(pre), /span style="color:#[\dA-Fa-f]+;--shiki-dark:/);
  });
});

test('unknown and unmarked code stays plain, including prototype names, blanks and escaped HTML', async () => {
  const tree = await render('~~~constructor\n</script>\n~~~\n\n~~~xyzabc\na  \n~~~\n\n~~~\na\n~~~\n\n    b');
  const blocks = tree.children.filter(node => node.type === 'element');
  assert.deepEqual(blocks.map(node => text(node.children[1])), ['</script>', 'a  ', 'a', 'b']);
  assert.deepEqual(blocks.map(node => text(node.children[0])), ['constructor', 'xyzabc', '纯文本', '纯文本']);
  assert.doesNotMatch(toHtml(tree), /<\/script>|--shiki/);
});

test('quoted and list code stay nested, inline and Mermaid nodes are left alone', async () => {
  const tree = await render('> ~~~go\n> x := 1\n> ~~~\n\n- item\n\n      code\n\n`inline`\n\n~~~mermaid\ngraph TD\n~~~');
  const html = toHtml(tree);
  assert.match(html, /<blockquote>\s*<div class="ltk-code">/);
  assert.match(html, /<li>\s*<p>item<\/p>\s*<div class="ltk-code">/);
  assert.match(html, /<p><code>inline<\/code><\/p>/);
  assert.match(html, /<pre><code class="language-mermaid">graph TD<\/code><\/pre>/);
});

test('highlighting is byte-stable when a worker is descheduled between tokens', async t => {
  const example = '~~~js\nif (attempt < 3) retry();\n~~~';
  const expected = toHtml(await render(example));
  let clock = Date.now();
  t.mock.method(Date, 'now', () => clock += 1000);
  assert.equal(toHtml(await render(example)), expected);
});
