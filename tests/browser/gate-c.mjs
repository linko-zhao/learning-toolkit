import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, firefox, webkit } from 'playwright';

const fixture = fileURLToPath(new URL('../fixtures/gate-c/', import.meta.url));
const cli = fileURLToPath(new URL('../../dist/cli.js', import.meta.url));
const work = mkdtempSync(join(tmpdir(), 'toolkit-c-'));
const source = join(work, 'source');
const replica = join(work, '另一工作目录');
const artifacts = process.env.BROWSER_ARTIFACTS || tmpdir();
mkdirSync(artifacts, { recursive: true });
const evidence = mkdtempSync(join(artifacts, 'gate-c-'));
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex');
function inventory(dir) {
  return Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(item => item.isFile()).map(item => relative(dir, join(item.parentPath, item.name)))
    .sort().map(file => [file, digest(join(dir, file))]));
}
const report = {
  sha: execFileSync('git', ['rev-parse', 'HEAD']).toString().trim(),
  dirty: !!execFileSync('git', ['status', '--porcelain']).length,
  command: process.argv.slice(1), node: process.version, builds: [], runs: [],
};
const downloads = { '读 数.js': 'unit/读 数.js', 'orders.json': 'shared/orders.json' };

const previewFile = downloads['读 数.js'];
const previewText = readFileSync(join(fixture, previewFile), 'utf8').replaceAll('\r\n', '\n');
const original = Buffer.from(previewText.replaceAll('\n', '\r\n'));

function build(mode) {
  const args = ['unit/lesson.md', '--mode', mode, '--resource-root', '.', '--render', 'view/render.json', '--json'];
  const run = (cwd, command, ...flags) => JSON.parse(execFileSync(process.execPath, [cli, command, ...args, ...flags], { cwd }));
  const check = run(source, 'check');
  const directory = mode === 'directory';
  const output = directory ? 'lesson' : 'lesson.html';
  function generate(cwd) {
    const built = run(cwd, 'build', '-o', output);
    assert.deepEqual(built.diagnostics, check.diagnostics);
    assert.equal(built.bytes, check.bytes);
    return directory ? inventory(built.output) : { [output]: digest(built.output) };
  }
  const hashes = generate(source);
  assert.deepEqual(generate(replica), hashes);
  const moved = join(work, directory ? '整课 移动' : '改名 后.html');
  renameSync(join(source, output), moved);
  const entry = directory ? join(moved, 'index.html') : moved;
  assert.ok(!readFileSync(entry, 'utf8').includes(source));
  report.builds.push({ mode, args, hashes, check });
  return { mode, url: pathToFileURL(entry).href };
}

async function inspect(browser, { mode, url }, javaScriptEnabled, width) {
  const engine = browser.browserType().name();
  const copy = engine === 'chromium' && javaScriptEnabled;
  const context = await browser.newContext({ offline: true, serviceWorkers: 'block', javaScriptEnabled,
    viewport: { width, height: 800 }, ...(copy && { permissions: ['clipboard-read', 'clipboard-write'] }) });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const run = { mode, engine, version: browser.version(), width, javaScriptEnabled, errors: [],
    expected: { downloads: 3, images: 3, ready: javaScriptEnabled ? 3 : 0, failures: javaScriptEnabled ? 2 : 0 } };
  report.runs.push(run);
  page.on('pageerror', error => run.errors.push(error.message));
  page.on('request', req => {
    const path = req.url().split('#')[0];
    if (path !== url && !/^(data|blob):/.test(path) &&
        !(mode === 'directory' && path.startsWith(new URL('assets/', url).href))) run.errors.push(path);
  });
  page.on('response', response => { if (!response.ok()) run.errors.push(response.url()); });
  try {
    await page.goto(url);
    // Compare the two rendered graphs by meaning, independent of font metrics.
    const diagrams = await page.locator('img[alt="Mermaid 图示"]').evaluateAll(images => images.map(i => i.src));
    assert.equal(diagrams.length, 2);
    run.graphs = [];
    for (const src of diagrams) {
      const svg = src.startsWith('data:') ? Buffer.from(src.split(',')[1], 'base64') : readFileSync(fileURLToPath(src));
      const graph = await page.evaluate(xml => {
        const doc = new DOMParser().parseFromString(xml, 'image/svg+xml');
        return {
          nodes: [...doc.querySelectorAll('g.node')].map(node => node.textContent.trim()),
          edges: [...doc.querySelectorAll('path[data-edge][marker-end]')].map(edge => edge.getAttribute('data-id')),
        };
      }, svg.toString());
      assert.deepEqual(graph, { nodes: ['请求', '查单'], edges: ['L_A_B_0'] });
      run.graphs.push(graph);
    }
    const section = page.locator('.ltk-section');
    const preview = page.locator('.ltk-preview');
    assert.equal(await section.getAttribute('open'), null);
    assert.equal(await preview.getAttribute('open'), null);
    if (javaScriptEnabled) {
      // Open the fragment as a fresh file navigation, including hidden ancestors.
      await page.goto('about:blank');
      await page.goto(url + '#' + encodeURIComponent('复算'));
      await page.waitForFunction(() => {
        const box = document.querySelector('h4:target')?.getBoundingClientRect();
        return box?.height && box.top >= 0 && box.bottom <= innerHeight;
      });
      const buttons = page.locator('[data-workbench] button');
      assert.deepEqual(await buttons.allTextContents(), ['扣款 1 笔', '再试一次', '再试一次']);
      assert.equal(await buttons.first().evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(19, 100, 82)');
      await buttons.first().click();
      assert.deepEqual(await buttons.allTextContents(), ['订单已存在', '再试一次', '再试一次']);
      for (const host of await page.locator('[data-state=error]').all()) {
        assert.match(await host.innerText(), /静态说明/);
      }
      if (width > 1000) {
        await section.locator('summary').click();
        await page.locator('nav a').getByText('参考答案', { exact: true }).click();
        await page.waitForFunction(() => document.querySelector('h3:target')?.offsetHeight > 0);
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        await page.goBack();
        await page.waitForFunction(() => document.querySelector('h4:target')?.offsetHeight > 0);
        await page.goForward();
        await page.waitForFunction(() => document.querySelector('h3:target')?.offsetHeight > 0);
      }
      assert.equal(await page.evaluate(() => window.orderMounts), 3);
    } else {
      await section.locator('summary').click();
      await page.locator('nav a').getByText('参考答案', { exact: true }).click();
      assert.equal(await page.locator('h3:target').innerText(), '参考答案');
    }
    assert.match(await section.innerText(), /只扣一次/);
    await preview.locator('summary').click();
    assert.match(await preview.locator('summary').innerText(), /读 数.js.*3 行/);
    assert.ok(await preview.locator('code span[style]').count());
    assert.equal(await preview.locator('.line').count(), 3);
    if (width < 400) assert.ok(await preview.locator('pre').evaluate(el => el.scrollWidth > el.clientWidth));
    if (copy) {
      assert.equal(await preview.locator('code').textContent(), previewText);
      await preview.getByRole('button', { name: '复制预览文本' }).click();
      await preview.getByText('已复制', { exact: true }).waitFor();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), previewText);
    }
    if (engine === 'chromium') {
      for (const [name, file] of Object.entries(downloads)) {
        const [download] = await Promise.all([page.waitForEvent('download'), page.locator('a[download="' + name + '"]').first().click()]);
        assert.equal(download.suggestedFilename(), name);
        assert.equal(digest(await download.path()), report.fixture[file]);
      }
    }
    run.actual = await page.evaluate(() => ({
      downloads: document.querySelectorAll('main a[download]').length,
      images: [...document.images].filter(i => i.complete && i.naturalWidth && i.width).length,
      ready: document.querySelectorAll('[data-state=ready]').length,
      failures: document.querySelectorAll('[data-state=error]').length,
    }));
    assert.deepEqual(run.actual, run.expected);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(run.errors, []);
    run.passed = true;
  } catch (error) {
    run.failure = error.stack;
    process.exitCode = 1;
    console.error(mode, engine, width, javaScriptEnabled, error.stack);
  } finally {
    if (run.passed) await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: join(evidence, [mode, engine, width, javaScriptEnabled].join('-') + '.png'), fullPage: true });
    await context.close();
  }
}

console.log('Gate C', evidence);
try {
  cpSync(fixture, source, { recursive: true });
  // Keep the checked-in fixture intact and exercise a CRLF attachment in both builds.
  writeFileSync(join(source, previewFile), original);
  report.fixture = inventory(source);
  cpSync(source, replica, { recursive: true });
  const lessons = ['single', 'directory'].map(build);
  rmSync(source, { recursive: true });
  rmSync(replica, { recursive: true });
  for (const engine of process.argv.includes('--matrix') ? [chromium, firefox, webkit] : [chromium]) {
    const browser = await engine.launch();
    try {
      for (const lesson of lessons) {
        await inspect(browser, lesson, true, 1280);
        await inspect(browser, lesson, true, 390);
        await inspect(browser, lesson, false, 390);
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  writeFileSync(join(evidence, 'report.json'), JSON.stringify(report, null, 2));
  rmSync(work, { recursive: true, force: true });
}
