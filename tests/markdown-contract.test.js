import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { readJson } from './contract-helpers.js';

const parser = unified().use(remarkParse).use(remarkGfm, { singleTilde: false });

function text(node) {
  return node.value ?? node.children?.map(text).join('') ?? '';
}

function links(tree) {
  const definitions = new Map();
  const targets = new Set();
  function visit(node) {
    if (node.type === 'definition') definitions.set(node.identifier, node.url);
    for (const child of node.children ?? []) visit(child);
  }
  visit(tree);
  function collect(node) {
    if (node.type === 'link' || node.type === 'image') targets.add(node.url);
    if (node.type === 'linkReference' || node.type === 'imageReference') {
      targets.add(definitions.get(node.identifier));
    }
    for (const child of node.children ?? []) collect(child);
  }
  collect(tree);
  return targets;
}

for (const project of ['mbi-02a', 'mar-l01']) {
  test(`${project} stable IDs map one-to-one to readable GitHub headings`, async () => {
    const metadata = await readJson(`fixtures/${project}/lesson-source.json`);
    const markdown = await readFile(`fixtures/${project}/content.md`, 'utf8');
    const tree = parser.parse(markdown);
    const mapped = [];

    tree.children.forEach((node, index) => {
      if (node.type !== 'paragraph' || node.children.some(({ type }) => type !== 'html')) return;
      const match = /^<a id="([a-z0-9]+(?:-[a-z0-9]+)*)"><\/a>$/.exec(node.children.map(({ value }) => value).join(''));
      assert.ok(match, `Unexpected raw HTML: ${node.value}`);
      const heading = tree.children[index + 1];
      assert.equal(heading?.type, 'heading');
      assert.equal(heading.depth, 2);
      assert.equal(heading.position.start.line, node.position.end.line + 1);
      mapped.push({ id: match[1], heading: text(heading) });
    });

    assert.deepEqual(mapped, metadata.sections.map(({ id, heading }) => ({ id, heading })));
    for (const acceptance of metadata.acceptance) {
      assert.ok(metadata.sections.some(({ id, kind }) => id === acceptance && kind === 'acceptance'));
    }
    const targets = links(tree);
    const sourceList = await readJson(`fixtures/${project}/sources.json`);
    const sources = new Map(sourceList.sources.map((source) => [source.id, source]));
    for (const resource of metadata.resources) {
      const referenced = targets.has(resource.path) || resource.source_ids.some((id) => {
        const source = sources.get(id);
        return source.path === resource.path && targets.has(source.url);
      });
      assert.ok(referenced, `Body does not link ${resource.path}`);
    }
  });
}

test('source IDs resolve and semantic IDs remain unique', async () => {
  for (const project of ['mbi-02a', 'mar-l01']) {
    const metadata = await readJson(`fixtures/${project}/lesson-source.json`);
    const sourceList = await readJson(`fixtures/${project}/sources.json`);
    const sourceIds = new Set(sourceList.sources.map(({ id }) => id));
    assert.equal(sourceIds.size, sourceList.sources.length);
    assert.equal(new Set(metadata.sections.map(({ id }) => id)).size, metadata.sections.length);
    assert.equal(new Set(metadata.resources.map(({ id }) => id)).size, metadata.resources.length);
    for (const resource of metadata.resources) {
      for (const sourceId of resource.source_ids) assert.ok(sourceIds.has(sourceId));
    }
  }
});

test('recorded GitHub render preserves explicit anchors and drops section comments', async () => {
  const rendered = await readFile('fixtures/github/anchor-probe.output.html', 'utf8');
  assert.ok(rendered.includes('<a id="user-content-explicit-id"></a>'));
  assert.ok(rendered.includes('<a name="user-content-named-anchor"></a>'));
  assert.ok(rendered.includes('<a href="#explicit-id">same-page explicit</a>'));
  assert.ok(rendered.includes('<a href="#mechanism">same-page comment</a>'));
  assert.ok(!rendered.includes('section: mechanism'));
  assert.ok(!rendered.includes('id="mechanism"'));
});
