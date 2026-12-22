import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { buildFixture } from './fixture.mjs';

const args = process.argv.slice(2);
const smoke = args.length === 1 && args[0] === '--smoke';
if (!smoke && args.length) throw Error('Usage: node tests/browser/gate-a.mjs [--smoke]');
const base = process.env.BROWSER_ARTIFACTS || tmpdir();
mkdirSync(base, { recursive: true });
const artifacts = mkdtempSync(join(base, smoke ? 'smoke-' : 'gate-a-'));
const sha256 = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const report = {
  mode: smoke ? 'source directory smoke' : 'renamed standalone HTML',
  command: ['node', 'tests/browser/gate-a.mjs', ...args],
  cli: ['node', 'dist/cli.js', 'build', 'lesson.md', '--output', 'out.html'],
  node: process.version,
  fixtureSha256: Object.fromEntries(['lesson.md', 'status.svg'].map(name =>
    [name, sha256(new URL('../fixtures/gate-a/' + name, import.meta.url))])),
  device: 'Chromium headless, simulated viewport',
  runs: [],
  passed: false,
};

const expected = {
  offline: true,
  title: '探索重试',
  h1: ['探索重试'],
  introduction: '先观察请求，再决定是否重试。',
  h2: ['1. 发送请求'],
  h3: ['判断状态'],
  list: ['记录时间', '保存响应'],
  quote: ['每次请求都有成本。'],
  code: ['if (attempt < 3) retry();'],
  headers: ['状态', '动作'],
  rows: [['成功', '返回'], ['超时', '重试']],
  image: true,
};

function readPage() {
  const visible = e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const texts = (selector, scope = document) =>
    [...scope.querySelectorAll(selector)].filter(visible).map(e => e.innerText);
  const image = document.querySelector('img[alt="状态图"]');
  return {
    offline: !navigator.onLine,
    title: document.title,
    h1: texts('h1'),
    introduction: texts('p')[0],
    h2: texts('h2'),
    h3: texts('h3'),
    list: texts('ul > li:not(nav li)'),
    quote: texts('blockquote'),
    code: texts('pre code'),
    headers: texts('thead th'),
    rows: [...document.querySelectorAll('tbody tr')].map(row => texts('td', row)),
    image: !!image && visible(image) && image.complete && image.naturalWidth > 0 && image.width > 0,
  };
}

async function inspect(browser, url, viewport, javaScriptEnabled) {
  const context = await browser.newContext({ viewport, javaScriptEnabled, offline: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(3000);
  const run = { viewport, javaScriptEnabled, expected: { ...expected, requestsOutsidePage: [], errors: [] }, actual: {} };
  report.runs.push(run);
  const requestsOutsidePage = [];
  const errors = [];
  context.on('request', request => {
    const target = request.url();
    if (target.split('#')[0] === url || target.startsWith('data:') || target.startsWith('blob:')) return;
    if (smoke && target === new URL('status.svg', url).href) return;
    requestsOutsidePage.push(target);
  });
  page.on('pageerror', error => errors.push(error.message));
  try {
    const deepLink = url + '#' + encodeURIComponent('判断状态');
    await page.goto(smoke ? url : deepLink);
    await page.evaluate(() => document.fonts.ready);
    run.actual = { ...await page.evaluate(readPage), requestsOutsidePage, errors };
    if (!smoke) {
      run.expected.noOverflow = true;
      run.actual.noOverflow = await page.evaluate(() =>
        document.documentElement.scrollWidth <= document.documentElement.clientWidth);
      run.expected.direct = '判断状态';
      run.actual.direct = await page.locator('h3:target').innerText();
      await page.waitForFunction(() => {
        const rect = document.querySelector('h3:target').getBoundingClientRect();
        return rect.top >= 0 && rect.bottom <= innerHeight;
      });
      run.expected.landings = [...expected.h2, ...expected.h3];
      run.actual.landings = [];
      for (const title of run.expected.landings) {
        const link = page.locator('nav').getByRole('link', { name: title, exact: true });
        if (!(await link.isVisible())) await page.locator('details.lds-toc > summary').click();
        await link.click();
        const heading = await page.waitForFunction(name => {
          const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
          if (!target?.matches('h2,h3') || target.innerText !== name) return false;
          const rect = target.getBoundingClientRect();
          return rect.top >= 0 && rect.bottom <= innerHeight && target.innerText;
        }, title);
        run.actual.landings.push(await heading.jsonValue());
      }
    }
    assert.deepEqual(run.actual, run.expected);
  } catch (error) {
    run.failure = error.message;
    process.exitCode = 1;
  } finally {
    run.screenshot = viewport.width + (javaScriptEnabled ? '' : '-nojs') + '.png';
    await page.screenshot({ path: join(artifacts, run.screenshot), fullPage: true });
    await context.close();
  }
}

const work = mkdtempSync(join(tmpdir(), 'toolkit-browser-'));
let browser;
try {
  report.sha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  report.dirty = !!execFileSync('git', ['status', '--porcelain']).length;
  const page = buildFixture(work, smoke);
  report.htmlSha256 = sha256(page);
  const url = pathToFileURL(page).href;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  report.chromium = browser.version();
  for (const width of smoke ? [1280] : [1280, 390, 320]) {
    for (const enabled of smoke ? [true] : [true, false]) {
      await inspect(browser, url, { width, height: 800 }, enabled);
    }
  }
  report.passed = !process.exitCode;
} catch (error) {
  report.failure = error.message;
  process.exitCode = 1;
} finally {
  writeFileSync(join(artifacts, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(report.mode, report.passed ? 'PASS' : 'FAIL', artifacts);
  await browser?.close();
  rmSync(work, { recursive: true, force: true });
}
