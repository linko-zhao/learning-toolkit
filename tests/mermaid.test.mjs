import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { DOMParser } from '@xmldom/xmldom';

import { convertMarkdown } from '../dist/markdown.js';
import { renderMermaid } from '../dist/mermaid.js';

const cli = fileURLToPath(new URL('../dist/cli.js', import.meta.url));

test('code needs no browser and diagrams distinguish a bad executable from an empty cache', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'mermaid-env-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const input = join(cwd, 'lesson.md');
  const output = join(cwd, 'lesson.html');
  const run = (command, executable) => spawnSync(process.execPath, [cli, command, 'lesson.md', '--json'], {
    cwd, encoding: 'utf8',
    env: { ...process.env, TMPDIR: cwd, PUPPETEER_EXECUTABLE_PATH: executable, PUPPETEER_CACHE_DIR: join(cwd, 'empty') },
  });
  const missing = join(cwd, 'missing');
  const graph = '~~~mermaid\nflowchart LR\nA --> B\n~~~';
  writeFileSync(input, '````text\n' + graph + '\n````');
  const good = run('build', missing);
  assert.equal(good.status, 0, good.stderr + good.stdout);
  const previous = readFileSync(output, 'utf8');
  assert.match(previous, /~~~mermaid/);
  assert.doesNotMatch(previous, /data:image\/svg\+xml;base64,/);
  writeFileSync(input, graph);
  for (const [command, executable] of [['check', undefined], ['build', missing]]) {
    const failed = run(command, executable);
    assert.equal(failed.status, 2, failed.stderr + failed.stdout);
    assert.equal(failed.stderr, '');
    const [diagnostic] = JSON.parse(failed.stdout).diagnostics;
    assert.equal(diagnostic.code, 'CONVERSION_ERROR');
    assert.match(diagnostic.message, /PUPPETEER_EXECUTABLE_PATH/);
    assert.match(diagnostic.message, executable ? /取消该变量/ : /puppeteer browsers install chrome-headless-shell/);
    assert.ok(!diagnostic.message.includes(cwd));
    assert.equal(readFileSync(output, 'utf8'), previous);
  }
  assert.deepEqual(readdirSync(cwd), ['lesson.html', 'lesson.md']);
});

test('repeated Mermaid sources are submitted once and replaced in their original containers', async () => {
  const definition = 'flowchart LR\nA-->B';
  const { tree } = convertMarkdown('~~~mermaid\n' + definition + '\n~~~\n\n> ~~~mermaid\n> flowchart LR\n> A-->B\n> ~~~', 'a.md');
  const requests = [];
  const diagnostics = await renderMermaid(tree, 'a.md', async sources => {
    requests.push(sources);
    return sources.map(() => ({ svg: '<svg id="diagram" xmlns="http://www.w3.org/2000/svg"/>', alt: '图' }));
  });
  assert.deepEqual(requests, [[definition]]);
  assert.deepEqual(diagnostics, []);
  const top = tree.children[0];
  const nested = tree.children.at(-1).children.find(node => node.tagName === 'p');
  assert.equal(top.tagName, 'p');
  assert.equal(nested.children[0].tagName, 'img');
  assert.notEqual(top.children[0].properties.src, nested.children[0].properties.src);
});

test('only responsive Mermaid roots with a valid viewBox get an intrinsic width', async () => {
  const box = '-50, -10, 535.7, 895.4';
  for (const [width, height, viewBox, expected] of [
    ['100%', null, box, '535.7'],
    [null, null, '4 4 880 1359', '880'],
    ['320px', '240px', box, '320px'],
    ['100%', '240px', box, '100%'],
    ['100%', null, '0 0 0 100', '100%'],
    ['100%', null, '0 0 100 -1', '100%'],
    ['100%', null, '0 0 1e999 100', '100%'],
    [null, null, '0 0 100', null],
    [null, null, 'x 0 100 100', null],
  ]) {
    const { tree } = convertMarkdown('~~~mermaid\ngraph LR\nA-->B\n~~~', 'a.md');
    const attrs = (width ? ` width="${width}"` : '') + (height ? ` height="${height}"` : '');
    const svg = `<svg${attrs} viewBox="${viewBox}"><svg width="100%" viewBox="0 0 1 1"/></svg>`;
    await renderMermaid(tree, 'a.md', async () => [{ svg, alt: '图' }]);
    const src = tree.children[0].children[0].properties.src;
    const xml = Buffer.from(src.split(',')[1], 'base64').toString();
    const root = new DOMParser().parseFromString(xml, 'image/svg+xml').documentElement;
    assert.equal(root.getAttribute('width'), expected, svg);
    assert.equal(root.getAttribute('height'), height);
    assert.equal(root.getAttribute('viewBox'), viewBox);
    assert.equal(root.firstChild.getAttribute('width'), '100%');
  }
});
