import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, firefox, webkit } from 'playwright';

const engines = [chromium, firefox, webkit];
const filter = process.argv[2];
if (process.argv.length > 3 || (filter && !engines.some(e => e.name() === filter))) {
  throw Error('Usage: node tests/browser/matrix.mjs [chromium|firefox|webkit]');
}
const cli = fileURLToPath(new URL('../../dist/cli.js', import.meta.url));
const fixture = new URL('../fixtures/gate-c/', import.meta.url);
const work = mkdtempSync(join(tmpdir(), 'toolkit-matrix-'));
const source = join(work, 'course');
const artifacts = process.env.BROWSER_ARTIFACTS || tmpdir();
mkdirSync(artifacts, { recursive: true });
const evidence = mkdtempSync(join(artifacts, 'matrix-'));
const digest = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const report = {
  sha: execFileSync('git', ['rev-parse', 'HEAD']).toString().trim(),
  dirty: !!execFileSync('git', ['status', '--porcelain']).length,
  command: ['node', 'tests/browser/matrix.mjs', ...process.argv.slice(2)], node: process.version,
  device: 'Simulated CSS viewports, no physical devices', builds: [], runs: [], passed: false,
};
const viewports = [[320, 640], [390, 844], [768, 1024], [1440, 900]];
const steps = ['核对请求', '检查交易记录', '验证重试结果'];
const wideRow = Array.from({ length: 18 }, (_, i) => '订单记录' + (i + 1));
const code = 'const orders = ' + JSON.stringify(wideRow) + ';';

// Extend only the isolated Markdown input. Do not patch either generated page.
function prepare() {
  cpSync(fixture, source, { recursive: true });
  const file = join(source, 'unit/lesson.md');
  appendFileSync(file, [
    '', '> [!TIP]\n> 复核时逐笔比对记录。', '第一次核对。[^audit]',
    wideRow.join('|') + '\n' + wideRow.map(() => '---').join('|') + '\n' + wideRow.map(() => '成功').join('|'),
    '~~~js\n' + code + '\n~~~',
    ...Array.from({ length: 24 }, (_, i) => '## 核对\n\n### 第' + (i + 1) + '轮\n\n' + (i === 2 ? '[去第二十轮](#第20轮)\n\n' : '') + steps.join('，').repeat(6)),
    '再次核对。[^audit]', '[^audit]: 保存原始交易记录。',
  ].join('\n\n'));
  report.markdownSha256 = digest(file);
  const lessons = ['single', 'directory'].map(mode => {
    const single = mode === 'single';
    const args = ['build', 'unit/lesson.md', '--resource-root', '.', '--render', 'view/render.json',
      '--mode', mode, '-o', single ? 'out.html' : 'out', '--json'];
    const built = JSON.parse(execFileSync(process.execPath, [cli, ...args], { cwd: source }));
    assert.deepEqual(built.diagnostics, []);
    const moved = join(work, single ? '改名 课件.html' : '移动 目录');
    renameSync(built.output, moved);
    const entry = single ? moved : join(moved, 'index.html');
    report.builds.push({ mode, args, bytes: built.bytes, sha256: digest(entry) });
    return { mode, url: pathToFileURL(entry).href };
  });
  rmSync(source, { recursive: true });
  return lessons;
}

// Firefox with page scripts disabled cannot run requestAnimationFrame-based waitForFunction.
async function landed(page, id, focus = false) {
  const deadline = Date.now() + 5000;
  let actual;
  do {
    actual = await page.evaluate(() => {
      const target = document.querySelector(':target');
      const rect = target?.getBoundingClientRect();
      return { id: target?.id, focus: document.activeElement?.id,
        visible: !!rect?.height && rect.top >= -1 && rect.bottom <= innerHeight + 1 };
    });
    if (actual.id === id && actual.visible && (!focus || actual.focus === id)) return id;
    await delay(50);
  } while (Date.now() < deadline);
  throw Error('Expected ' + id + ', got ' + JSON.stringify(actual));
}

async function inspect(browser, { mode, url }, [width, height], javaScriptEnabled) {
  const engine = browser.browserType().name();
  const viewport = { width, height };
  const context = await browser.newContext({ viewport, javaScriptEnabled, offline: true,
    serviceWorkers: 'block', colorScheme: width === 768 ? 'dark' : 'light' });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const run = { mode, engine, version: browser.version(), viewport, javaScriptEnabled, errors: [],
    expected: { history: ['核对-2', '第20轮', '核对-2', '第20轮', '第20轮'], notes: ['toolkit:fnref-1', 'toolkit:fnref-1-2'],
      images: 3, downloads: 3, mounted: javaScriptEnabled ? 3 : 0, failures: javaScriptEnabled ? 2 : 0,
      overflow: false, codeScroll: true, tableScroll: true },
    actual: { history: [], notes: [] } };
  report.runs.push(run);
  async function capture(name) {
    // LDS updates the current TOC entry on the next animation frame.
    if (javaScriptEnabled && name !== 'failure') {
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    }
    await page.screenshot({ path: join(evidence, [mode, engine, width, javaScriptEnabled, name].join('-') + '.png') });
  }
  page.on('pageerror', error => run.errors.push(error.message));
  context.on('request', req => {
    const path = req.url().split('#')[0];
    if (path !== url && !/^(data|blob):/.test(path) &&
        !(mode === 'directory' && path.startsWith(new URL('assets/', url).href))) run.errors.push(path);
  });
  page.on('requestfailed', req => run.errors.push(req.url()));
  try {
    await page.goto(url);
    assert.equal(await page.title(), '重试会重复扣款吗？');
    assert.equal(await page.locator('nav a').count(), 55);
    if (width === 1440 || width === 320) await capture('home');
    await page.locator('.ltk-section summary').press('Enter');
    assert.match(await page.locator('.ltk-section').innerText(), /只扣一次/);
    await page.locator('.ltk-preview summary').press('Enter');
    assert.ok(await page.locator('.ltk-preview pre').isVisible());
    assert.equal(await page.locator('.ltk-preview code').textContent(), readFileSync(new URL('unit/读 数.js', fixture), 'utf8'));
    if (width === 390 || width === 768) {
      await page.locator('h3#参考答案').evaluate(e => e.scrollIntoView());
      await capture('answer');
    }
    const pre = page.locator('article > .ltk-code pre');
    assert.equal(await pre.textContent(), code);
    await page.locator('.toolkit-alert').evaluate(e => e.scrollIntoView());
    if (width === 390 || width === 1440) await capture('alert-table-code');
    for (const [key, target] of [['codeScroll', pre], ['tableScroll', page.locator('.lds-table-scroll')]]) {
      run.actual[key] = await target.evaluate(e => {
        e.scrollLeft = 100;
        return e.scrollLeft > 0 && scrollX === 0;
      });
    }
    if (javaScriptEnabled) {
      const wrap = page.locator('article > .ltk-code').getByText('换行', { exact: true });
      await wrap.press('Enter');
      assert.equal(await wrap.getAttribute('aria-pressed'), 'true');
      assert.equal(await pre.textContent(), code);
      await wrap.press('Enter');
    }
    await page.goto(url + '#' + encodeURIComponent('核对-2'));
    run.actual.history.push(await landed(page, '核对-2'));
    // Activating an offscreen TOC link scrolls to the menu before the browser
    // saves history. Use an in-view paragraph link to check scroll restoration.
    await page.getByText('去第二十轮', { exact: true }).press('Enter');
    run.actual.history.push(await landed(page, '第20轮'));
    await page.goBack();
    run.actual.history.push(await landed(page, '核对-2'));
    await page.goForward();
    run.actual.history.push(await landed(page, '第20轮'));

    await page.goto(url + '#' + encodeURIComponent('核对-2'));
    await landed(page, '核对-2');
    const link = page.locator('nav a').getByText('第20轮', { exact: true });
    if (!await link.isVisible()) await page.locator('.lds-toc summary').press('Enter');
    await link.press('Enter');
    run.actual.history.push(await landed(page, '第20轮', javaScriptEnabled));
    if (javaScriptEnabled) {
      assert.equal(await link.getAttribute('aria-current'), 'location');
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    }
    const refs = page.locator('[data-footnote-ref]');
    assert.equal(await refs.count(), 2);
    for (let i = 0; i < 2; i++) {
      await refs.nth(i).press('Enter');
      await landed(page, 'toolkit:fn-1');
      await page.locator('[data-footnote-backref]').nth(i).press('Enter');
      run.actual.notes.push(await landed(page, run.expected.notes[i]));
    }
    Object.assign(run.actual, await page.evaluate(() => ({
      images: [...document.images].filter(img => img.complete && img.naturalWidth > 0 && img.width > 0).length,
      downloads: document.querySelectorAll('a[download][href^="data:"]').length,
      mounted: document.querySelectorAll('[data-state=ready]').length,
      failures: document.querySelectorAll('[data-state=error]').length,
      overflow: document.documentElement.scrollWidth > innerWidth,
    })));
    assert.deepEqual(run.actual, run.expected);
    assert.deepEqual(run.errors, []);
    run.passed = true;
  } catch (error) {
    process.exitCode = 1;
    run.failure = error.stack;
    console.error(mode, engine, width, javaScriptEnabled, error.stack);
    await capture('failure');
  } finally {
    await context.close();
  }
}

console.log('M3 matrix', evidence);
try {
  const lessons = prepare();
  for (const engine of engines) {
    if (filter && filter !== engine.name()) continue;
    const browser = await engine.launch();
    try {
      for (const lesson of lessons) {
        for (const viewport of viewports) {
          for (const enabled of [true, false]) await inspect(browser, lesson, viewport, enabled);
        }
      }
    } finally {
      await browser.close();
    }
    console.log(engine.name(), report.runs.filter(r => r.engine === engine.name() && r.passed).length, '/16');
  }
  report.passed = report.runs.every(run => run.passed);
} finally {
  writeFileSync(join(evidence, 'report.json'), JSON.stringify(report, null, 2));
  rmSync(work, { recursive: true, force: true });
}
