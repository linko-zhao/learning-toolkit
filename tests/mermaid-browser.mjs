import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { isSafeSvg } from '../dist/svg.js';

const cli = fileURLToPath(new URL('../dist/cli.js', import.meta.url));
const fenced = source => '~~~mermaid\n' + source + '\n~~~';
const flow = 'flowchart LR\n A[尝试] --> B[退出]';
const sequence = 'sequenceDiagram\n A->>B: 中文请求';
const state = 'stateDiagram-v2\n [*] --> 就绪\n 就绪 --> [*]';

function setup(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'mermaid-real-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  function run(command, status, env = {}, args = []) {
    const start = performance.now();
    const result = spawnSync(process.execPath, [cli, command, '图.md', '--json', ...args], {
      cwd, encoding: 'utf8', env: { ...process.env, TMPDIR: cwd, ...env },
    });
    t.diagnostic(command + ' ' + Math.round(performance.now() - start) + 'ms');
    assert.equal(result.status, status, result.stdout + result.stderr);
    assert.equal(result.stderr, '');
    const report = JSON.parse(result.stdout);
    assert.equal(report.success, status === 0);
    return report;
  }
  return { cwd, input: join(cwd, '图.md'), output: join(cwd, '图.html'), run };
}

test('official CLI diagrams are deterministic, self-contained and visible with scripting disabled', async t => {
  const { cwd, input, output, run } = setup(t);
  writeFileSync(input, [flow, sequence, state, flow].map(fenced).join('\n\n'));
  writeFileSync(join(cwd, '.puppeteerrc.cjs'), 'throw Error("must not execute course configuration")');
  run('check', 0);
  assert.deepEqual(readdirSync(cwd), ['.puppeteerrc.cjs', '图.md']);
  const hashes = [1, 2].map(() => {
    run('build', 0);
    return createHash('sha256').update(readFileSync(output)).digest('hex');
  });
  t.diagnostic('HTML SHA-256 ' + hashes.join(' / '));
  assert.equal(hashes[0], hashes[1]);
  const destination = mkdtempSync(join(tmpdir(), 'moved-'));
  t.after(() => rmSync(destination, { recursive: true, force: true }));
  const moved = join(destination, '中文.html');
  renameSync(output, moved);
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  t.diagnostic('Chromium ' + browser.version());
  const page = await browser.newPage({ offline: true, javaScriptEnabled: false });
  await page.goto(pathToFileURL(moved).href);
  assert.equal(await page.locator('pre').count(), 0);
  assert.equal(await page.locator('figure.lds-figure img').count(), 4);
  const images = await page.locator('img').evaluateAll(images =>
    images.map(img => img.checkVisibility() && img.complete && img.naturalWidth > 0 && img.src));
  assert.equal(images.length, 4);
  const used = new Set();
  for (const [i, src] of images.entries()) {
    assert.match(src, /^data:image\/svg\+xml;base64,/);
    const svg = Buffer.from(src.split(',')[1], 'base64').toString();
    assert.ok(isSafeSvg(svg));
    assert.ok(svg.includes(['尝试', '中文请求', '就绪', '尝试'][i]));
    const ids = new Set([...svg.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]));
    assert.ok(ids.size > 1);
    for (const id of ids) {
      assert.ok(!used.has(id), 'duplicate ' + id);
      used.add(id);
    }
    for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.has(id), 'broken ' + id);
  }
});

test('wide Mermaid diagrams open at the same scrollable original size in both modes', async t => {
  const { cwd, input, output, run } = setup(t);
  writeFileSync(input, fenced(sequence + '\n B->>C: 转发\n C->>D: 查询'));
  run('build', 0);
  run('build', 0, {}, ['--mode', 'directory', '-o', 'lesson']);
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({ offline: true, viewport: { width: 320, height: 640 } });
  const stage = page.locator('.lds-viewer-stage');
  const size = () => stage.evaluate(async el => {
    const img = el.querySelector('img');
    await img.decode();
    return [img.width, img.height, el.scrollWidth - el.clientWidth];
  });
  const sizes = [];
  for (const path of [output, join(cwd, 'lesson', 'index.html')]) {
    await page.goto(pathToFileURL(path).href);
    const image = page.locator('.lds-figure-media img');
    const src = await image.getAttribute('src');
    const svg = path === output
      ? Buffer.from(src.split(',')[1], 'base64')
      : readFileSync(new URL(src, pathToFileURL(path)));
    const [width, height] = await page.evaluate(xml => {
      const box = new DOMParser().parseFromString(xml, 'image/svg+xml').documentElement.viewBox.baseVal;
      return [box.width, box.height];
    }, svg.toString());
    const reading = await image.evaluate(img => img.width);
    assert.ok(reading > 0 && reading <= 320 && width > 320);
    await page.locator('.lds-figure-open').press('Enter');
    const fit = await size();
    await page.getByRole('button', { name: '原始尺寸' }).click();
    const original = await size();
    t.diagnostic(JSON.stringify({ mode: path === output ? 'single' : 'directory', width, height, reading, fit, original }));
    assert.ok(Math.abs(original[0] - width) <= 1 && Math.abs(original[1] - height) <= 1);
    assert.ok(original[0] > fit[0] && original[2] > 0);
    await stage.press('ArrowRight');
    await page.waitForFunction(() => document.querySelector('.lds-viewer-stage').scrollLeft > 0);
    await page.getByRole('button', { name: '适屏' }).click();
    assert.deepEqual(await size(), fit);
    sizes.push({ reading, fit, original });
  }
  assert.deepEqual(sizes[0], sizes[1]);
});

test('both commands report original fence locations, refuse configuration and preserve the last preview', t => {
  const { cwd, input, output, run } = setup(t);
  const bad = 'flowchart LR\n A-->[';
  writeFileSync(input, '# 标题\n\n' + [bad, bad, '%%{init: {"securityLevel":"loose"}}%%\n' + flow,
    '---\nconfig: {}\n---\n' + flow].map(fenced).join('\n'));
  writeFileSync(output, 'previous');
  const checked = run('check', 1);
  const built = run('build', 1);
  assert.deepEqual(checked.diagnostics, built.diagnostics);
  assert.deepEqual(checked.diagnostics.map(d => [d.line, d.column]), [[3, 1], [7, 1], [11, 1], [16, 1]]);
  assert.match(checked.diagnostics[0].message, /正文第 5 行/);
  assert.match(checked.diagnostics[1].message, /正文第 9 行/);
  assert.match(checked.diagnostics[2].message, /内部配置/);
  assert.match(checked.diagnostics[3].message, /内部配置/);
  assert.equal(readFileSync(output, 'utf8'), 'previous');
  assert.deepEqual(readdirSync(cwd), ['图.html', '图.md']);
});

test('missing Mermaid package files are environment errors with no local paths', t => {
  const { cwd, input, output, run } = setup(t);
  writeFileSync(input, fenced(flow));
  writeFileSync(output, 'previous');
  // Redirect only the font lookup in the child processes, leaving node_modules intact.
  const preload = join(cwd, 'missing-font.mjs');
  writeFileSync(preload, `
    import fs from 'node:fs/promises';
    import { syncBuiltinESMExports } from 'node:module';
    const realpath = fs.realpath;
    fs.realpath = (path, ...args) => realpath(String(path).endsWith('400.css') ? path + '.missing' : path, ...args);
    syncBuiltinESMExports();
  `);
  for (const command of ['check', 'build']) {
    const { diagnostics } = run(command, 2, { NODE_OPTIONS: '--import=' + pathToFileURL(preload).href });
    assert.deepEqual(diagnostics.map(d => d.code), ['CONVERSION_ERROR']);
    assert.match(diagnostics[0].message, /Mermaid CLI/);
    assert.doesNotMatch(diagnostics[0].message, /node_modules|400\.css/);
    assert.equal(readFileSync(output, 'utf8'), 'previous');
  }
});

test('environment error terms in malformed diagrams stay content errors for both commands', t => {
  const { input, output, run } = setup(t);
  writeFileSync(input, ['flowchart LR\nTimeout-->[', 'Protocol error: Target closed', 'ENOENT: realpath 400.css'].map(fenced).join('\n\n'));
  writeFileSync(output, 'previous');
  for (const command of ['check', 'build']) {
    const { diagnostics } = run(command, 1);
    assert.deepEqual(diagnostics.map(d => [d.code, d.line, d.column]), [
      ['INVALID_MERMAID', 1, 1],
      ['INVALID_MERMAID', 6, 1],
      ['INVALID_MERMAID', 10, 1],
    ]);
    assert.match(diagnostics[0].message, /正文第 3 行/);
    assert.equal(readFileSync(output, 'utf8'), 'previous');
  }
});
