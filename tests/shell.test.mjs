import assert from 'node:assert/strict';
import { test } from 'node:test';
import { convertMarkdown } from '../dist/markdown.js';
import { renderPage } from '../dist/shell.js';
import { loadLds } from '../dist/lds.js';

test('one shell keeps the opening in place and links both levels using the indexed IDs', () => {
  const doc = convertMarkdown('# 第一课\n\n先观察。\n\n## 1. 例子\n### 重试\n#### 细节\n## 重试', 'demo.md');
  const page = renderPage(doc);
  assert.equal(page.split('class="lds-page-shell"').length, 2);
  assert.equal(page.split(loadLds().js).length, 2);
  assert.equal(page.split('<h1').length, 2);
  assert.match(page, /<title>第一课<\/title>/);
  assert.match(page, /<h1 id="第一课">第一课<\/h1>\s*<p>先观察。<\/p>\s*<h2/);
  const nav = page.match(/<nav .*?<\/nav>/s)[0];
  assert.match(nav, /1\. 例子<\/a><ul><li>/);
  assert.deepEqual([...nav.matchAll(/href="#([^"]+)"/g)].map(m => decodeURIComponent(m[1])),
    ['1-例子', '重试', '重试-1']);
  assert.match(page, /<h4 id="细节">/);
});

test('a short untitled note gets a filename without empty navigation or script', () => {
  const page = renderPage(convertMarkdown('只有正文。', '目录/note.md'));
  assert.match(page, /<title>note.md<\/title>/);
  assert.match(page, /<h1>note.md<\/h1><p>只有正文。<\/p>/);
  assert.doesNotMatch(page, /<nav|<details|<script/);
});

test('heading labels are escaped and skipped levels stay usable without a synthetic parent', () => {
  const page = renderPage(convertMarkdown('# `</title><script>`\n### `</a><img>`', 'a.md'));
  assert.equal(page.split('<script>').length, 2);
  assert.doesNotMatch(page, /<img>|<h2/);
  assert.match(page, /<nav aria-label="目录"><ul><li><a href="#aimg">/);
});

test('wide tables get a local scroll region even inside a quote, without mutating the tree', () => {
  const doc = convertMarkdown('> |abc|\n> |---|\n> |xyz|', 'a.md');
  const original = structuredClone(doc.tree);
  const page = renderPage(doc);
  assert.match(page, /<div class="lds-table-scroll lds-local-scroll"[^>]*><table class="lds-table">/);
  assert.deepEqual(doc.tree, original);
});

test('independent images reuse one viewer and expose escaped captions outside the TOC', () => {
  const page = renderPage(convertMarkdown([
    '# 图表', '## 图集', '![过程](a.svg "过程 <2>")', '', '![终点](b.png)', '', '旁注 ![图标](c.png "行内")',
  ].join('\n'), 'a.md'));
  assert.equal(page.split(loadLds(true).figureJs).length, 2);
  assert.equal(page.split('<figure ').length, 3);
  assert.equal(page.split('<figcaption ').length, 2);
  assert.match(page, /<figcaption class="lds-figure-caption">过程 &#x3C;2><\/figcaption>/);
  assert.match(page, /<img src="b.png" alt="终点"><\/div><\/figure>/);
  assert.match(page, /<p>旁注 <img src="c.png" alt="图标" title="行内"><\/p>/);
  assert.doesNotMatch(page.match(/<nav .*?<\/nav>/s)[0], /过程|终点|图标/);
  const inline = renderPage(convertMarkdown('正文 ![图标](c.png)', 'a.md'));
  assert.doesNotMatch(inline, /<figure|<script>|\.lds-viewer/);
});
