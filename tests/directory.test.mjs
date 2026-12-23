import assert from 'node:assert/strict';
import { linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import fs from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { DirectoryOutput } from '../dist/directory.js';
import { convertMarkdown } from '../dist/markdown.js';
import { renderMermaid } from '../dist/mermaid.js';
import { preview } from '../dist/preview.js';
import { prepareResources } from '../dist/resources.js';

function setup(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'directory-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, 'a.md');
  const output = join(root, 'out');
  writeFileSync(file, '# A\n## B');
  async function run(exit, options = {}) {
    const result = await preview({ file, output, mode: 'directory', command: 'build', ...options });
    assert.equal(result.exit, exit, JSON.stringify(result.diagnostics));
    if (exit === 2) assert.equal(result.diagnostics[0].target, 'output');
    return result;
  }
  return { root, file, output, run };
}

function inventory(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(e => e.isFile()).map(e => {
      const name = join(e.parentPath, e.name);
      return [name.slice(dir.length + 1), readFileSync(name)];
    }).sort(([a], [b]) => a.localeCompare(b));
}

test('directory mode preserves original bytes and download names with stable, relative URLs', async t => {
  const { root, file, output, run } = setup(t);
  mkdirSync(join(root, 'shared'));
  const original = Buffer.from([0, 255, 1]);
  writeFileSync(join(root, 'shared/读 #.txt'), original);
  writeFileSync(join(root, '读 #.txt'), 'other');
  writeFileSync(file, '# A\n## B\n[一](读%20%23.txt) [二](shared/读%20%23.txt)');
  const check = await run(0, { command: 'check' });
  assert.ok(!readdirSync(root).includes('out'));
  mkdirSync(output);
  const build = await run(0);
  const before = inventory(output);
  assert.equal(build.bytes, before.reduce((n, [, bytes]) => n + bytes.length, 0));
  assert.equal(check.bytes, build.bytes);
  assert.deepEqual(check.diagnostics, build.diagnostics);
  const html = readFileSync(join(output, 'index.html'), 'utf8');
  assert.ok(!html.includes(root));
  assert.equal(html.match(/download="读 #.txt"/g).length, 2);
  const urls = [...html.matchAll(/data-asset="(assets\/files\/[^"]+)"/g)].map(m => decodeURIComponent(m[1]));
  assert.equal(urls[0], 'assets/files/读 #.txt');
  assert.match(urls[1], /^assets\/files\/读 #-[a-f0-9]{10}\.txt$/);
  const downloads = [...html.matchAll(/href="data:application\/octet-stream;base64,([^"]+)"/g)]
    .map(m => Buffer.from(m[1], 'base64'));
  assert.deepEqual(downloads, [Buffer.from('other'), original]);
  assert.deepEqual(urls.map(url => readFileSync(join(output, url))), downloads);
  await run(0);
  assert.deepEqual(inventory(output), before);
  writeFileSync(file, '# New');
  await run(0);
  assert.ok(!readdirSync(join(output, 'assets')).includes('files'));
});

test('directory references reuse one file read, shared with configuration, and one diagram computation', async t => {
  const { root, file, output } = setup(t);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" id="diagram"/>';
  writeFileSync(join(root, 'picture.svg'), svg);
  linkSync(join(root, 'picture.svg'), join(root, 'alias.svg'));
  const diagram = '~~~mermaid\nflowchart LR\nA-->B\n~~~';
  const before = fs.readFile;
  let reads = 0;
  t.mock.method(fs, 'readFile', (...args) => { reads++; return before(...args); });
  syncBuiltinESMExports();
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); });
  for (let round = 1; round <= 2; round++) {
    const { tree, resources } = convertMarkdown(
      '![a](picture.svg#a) ![b](alias.svg#b) [file](alias.svg)\n\n' + diagram + '\n\n' + diagram, file);
    const dir = new DirectoryOutput();
    const loaded = await prepareResources(resources, file, root, dir);
    assert.deepEqual(loaded.diagnostics, []);
    await loaded.load('picture.svg', file);
    assert.equal(reads, round);
    assert.equal(resources[0].node.properties.src, 'assets/images/picture.svg#a');
    assert.equal(resources[1].node.properties.src, 'assets/images/picture.svg#b');
    assert.equal(resources[2].node.properties.dataAsset, 'assets/files/alias.svg');
    let calls = 0;
    const diagnostics = await renderMermaid(tree, file, async sources => {
      calls++;
      assert.deepEqual(sources, ['flowchart LR\nA-->B']);
      return [{ svg, alt: '图' }];
    }, dir);
    assert.deepEqual(diagnostics, []);
    assert.equal(calls, 1);
    dir.finish('index');
    await dir.commit(output + round, new Set());
  }
  assert.deepEqual(inventory(output + 1), inventory(output + 2));
  assert.equal(readdirSync(join(output + 1, 'assets/diagrams')).length, 2);
});

test('source, config and resource aliases inside a valid output prevent its replacement', async t => {
  const { root, output, run, file } = setup(t);
  writeFileSync(join(root, 'cfg.json'), '{}');
  writeFileSync(file, '[data](cfg.json)');
  await run(0);
  const before = inventory(output);
  symlinkSync('out', join(root, 'alias'), 'dir');
  const resource = join(root, 'alias/assets/files/cfg.json');
  await run(2, { file: resource });
  await run(2, { render: resource });
  await run(2, { output: join(root, 'alias') });
  await run(2, { output: root });
  await run(2, { output: file });
  await run(2, { output: join(file, 'child') });
  writeFileSync(file, '[data](alias/assets/files/cfg.json)');
  await run(2);
  assert.deepEqual(inventory(output), before);
});

test('unrelated, changed and linked output entries are never discarded', async t => {
  const { root, output, run } = setup(t);
  await run(0);
  const unrelated = join(root, 'unrelated');
  mkdirSync(unrelated);
  writeFileSync(join(unrelated, 'index.html'), 'foreign');
  await run(2, { output: unrelated });
  const entry = join(output, 'assets/styles/extra');
  for (const create of [() => writeFileSync(entry, 'extra'), () => mkdirSync(entry),
    () => symlinkSync(unrelated, entry), () => linkSync(join(unrelated, 'index.html'), entry)]) {
    create();
    await run(2);
    assert.ok(readdirSync(join(output, 'assets/styles')).includes('extra'));
    rmSync(entry, { recursive: true });
  }
  writeFileSync(join(output, 'index.html'), 'user edit');
  await run(2);
  assert.equal(readFileSync(join(output, 'index.html'), 'utf8'), 'user edit');
  assert.equal(readFileSync(join(unrelated, 'index.html'), 'utf8'), 'foreign');
});

for (const [op, failAt] of [['writeFile', 2], ['rename', 1], ['rename', 2]]) {
  test(op + ' failure at call ' + failAt + ' restores the output and cleans up staging', async t => {
    const { root, file, run } = setup(t);
    await run(0);
    writeFileSync(file, '# Changed');
    writeFileSync(join(root, 'other'), 'untouched');
    const before = inventory(root);
    const real = fs[op];
    let calls = 0;
    t.mock.method(fs, op, async (...args) => {
      if (++calls === failAt) throw new Error('injected');
      return real(...args);
    });
    syncBuiltinESMExports();
    t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); });
    assert.equal((await run(2)).diagnostics[0].message, 'injected');
    assert.deepEqual(inventory(root), before);
    assert.deepEqual(readdirSync(root), ['a.md', 'other', 'out']);
  });
}
