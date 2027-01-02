import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { convertMarkdown } from '../dist/markdown.js';
import { renderPage } from '../dist/shell.js';
import { tableEdgeCues, tableEdgeFixture } from './fixtures/tables/edges.mjs';

const fixture = new URL('./fixtures/tables/lesson.md', import.meta.url);

test('table layout preserves semantics and emits static cues only for likely wide tables', () => {
  const doc = convertMarkdown(readFileSync(fixture, 'utf8'), 'lesson.md');
  const original = structuredClone(doc.tree);
  const page = renderPage(doc);
  const regions = [...page.matchAll(/<div class="lds-table-scroll lds-local-scroll"([^>]+)>/g)];
  assert.equal(regions.length, 4);
  const describedBy = regions.map(([, properties]) => {
    assert.match(properties, /tabindex="0"/);
    assert.match(properties, /role="region"/);
    assert.match(properties, /aria-label="表格"/);
    return properties.match(/aria-describedby="([^"]+)"/)?.[1];
  });
  assert.deepEqual(describedBy, ['toolkit:table-cue-1', undefined, 'toolkit:table-cue-3', 'toolkit:table-cue-4']);
  assert.deepEqual([...page.matchAll(/<p class="lds-scroll-cue" id="([^"]+)">([^<]+)<\/p>/g)].map(([, id, text]) => {
    assert.match(text, /超出显示区域时可横向滚动.*方向键/);
    return id;
  }), describedBy.filter(Boolean));
  for (const id of describedBy.filter(Boolean)) assert.equal(page.split(` id="${id}"`).length, 2);
  assert.match(page, /id="toolkittable-cue-1"/);
  assert.match(page, /aria-describedby="toolkit:footnote-label"/);
  assert.match(page, /<blockquote>[\s\S]*?id="toolkit:table-cue-3"[\s\S]*?<\/blockquote>/);
  assert.match(page, /<li>[\s\S]*?id="toolkit:table-cue-4"[\s\S]*?<\/li>/);
  assert.equal([...page.matchAll(/<th scope="col">/g)].length, 15);
  assert.equal([...page.matchAll(/<th>/g)].length, 0);
  assert.equal(renderPage(doc), page);
  assert.deepEqual(doc.tree, original);
});

test('non-rendered markup and link destinations do not make short tables wide', () => {
  const source = '| [a](https://example.test/' + 'long'.repeat(80) + ') | **b** |\n| :---: | ---: |\n| c | d |';
  const page = renderPage(convertMarkdown(source, 'lesson.md'));
  assert.match(page, /<th align="center" scope="col"><a href=/);
  assert.match(page, /<th align="right" scope="col"><strong>b<\/strong><\/th>/);
  assert.doesNotMatch(page, /aria-describedby="toolkit:table-cue-|<p class="lds-scroll-cue"/);
});

test('broad glyphs and spacing marks get cues while short controls remain unchanged', () => {
  const page = renderPage(convertMarkdown(tableEdgeFixture, 'edges.md'));
  const regions = [...page.matchAll(/<div class="lds-table-scroll lds-local-scroll"([^>]+)>/g)];
  assert.deepEqual(regions.map(([, properties]) => properties.includes('aria-describedby=')), tableEdgeCues);
  for (const text of ['Café Café', 'Café Café'.normalize('NFD')]) {
    assert.ok(page.includes(`<th scope="col">${text}</th>`), 'rendered spelling must be preserved');
  }
});
