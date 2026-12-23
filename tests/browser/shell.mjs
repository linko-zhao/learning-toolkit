import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const work = mkdtempSync(join(tmpdir(), 'shell-'));
const url = pathToFileURL(join(work, 'lesson.html')).href;
const alerts = ['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION'];

function build() {
  const sections = Array.from({ length: 40 }, (_, i) => '## 章节' + i + '\n\n' + '内容与证据。'.repeat(80));
  writeFileSync(join(work, 'wide.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="800"><rect width="1600" height="800" fill="green"/></svg>');
  writeFileSync(join(work, 'lesson.md'), [
    '# 阅读', '![示例图](wide.svg "原始尺寸")', '行内 ![图标](wide.svg)',
    ...alerts.map(type => '> [!' + type + ']\n> 内容'),
    '|甲|乙|丙|\n|:---|:---:|---:|\n|1|2|3|',
    ...sections, '### 答案', '#### 说明', '##### 详情', '###### 原件', '结论。'.repeat(400),
  ].join('\n\n'));
  const cli = fileURLToPath(new URL('../../dist/cli.js', import.meta.url));
  execFileSync(process.execPath, [cli, 'build', 'lesson.md'], { cwd: work });
}

async function content(page) {
  await page.goto(url);
  assert.equal(await page.locator('nav a').count(), 41);
  assert.equal(await page.locator('figure').count(), 1);
  assert.equal(await page.locator('figcaption').innerText(), '原始尺寸');
  assert.equal(await page.locator('p > img').getAttribute('alt'), '图标');
  assert.deepEqual(await page.locator('.toolkit-alert-label').allInnerTexts(),
    ['提示 (NOTE)', '技巧 (TIP)', '重要 (IMPORTANT)', '警告 (WARNING)', '注意 (CAUTION)']);
  assert.deepEqual(await page.locator('td').evaluateAll(cells => cells.map(c => getComputedStyle(c).textAlign)),
    ['left', 'center', 'right']);
  assert.ok(await page.locator('figure img').evaluate(img =>
    img.width <= innerWidth && img.width > 0 && Math.abs(img.width - 2 * img.height) <= 1));
  const trigger = page.getByRole('button', { name: '放大查看 示例图' });
  await trigger.press('Enter');
  await page.locator('dialog[open]').waitFor();
  await page.getByRole('button', { name: '原始尺寸' }).press('Enter');
  assert.equal(await page.locator('dialog img').evaluate(img => img.width), 1600);
  await page.keyboard.press('Escape');
  await page.locator('dialog').waitFor({ state: 'detached' });
  assert.ok(await trigger.evaluate(button => button === document.activeElement));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function collapsedNavigation(page) {
  const paragraphs = '\n\n检查订单记录。'.repeat(80);
  writeFileSync(join(work, 'long.md'), [
    '# 记录', '## 开篇' + paragraphs, '## 练习' + paragraphs, '### 答案', '结果', '## 总结' + paragraphs,
  ].join('\n\n'));
  writeFileSync(join(work, 'render.json'), JSON.stringify({ collapse: [{ section: ['练习'] }, { section: ['答案'] }] }));
  const cli = fileURLToPath(new URL('../../dist/cli.js', import.meta.url));
  execFileSync(process.execPath, [cli, 'build', 'long.md', '--render', 'render.json'], { cwd: work });
  await page.goto(pathToFileURL(join(work, 'long.html')).href);
  for (const name of ['开篇', '总结']) {
    await page.evaluate(id => scrollTo(0, document.getElementById(id).offsetTop + 500), name);
    await page.waitForFunction(id => document.querySelector('nav [aria-current]')?.textContent === id, name);
  }
  await page.locator('nav a').getByText('答案', { exact: true }).press('Enter');
  await page.waitForFunction(() => document.querySelector('h3:target')?.offsetHeight > 0);
  assert.equal(await page.locator('.ltk-section[open]').count(), 2);
}

async function navigation(page) {
  const go = async name => {
    const link = page.locator('nav').getByRole('link', { name, exact: true });
    if (!await link.isVisible()) await page.locator('.lds-toc summary').press('Enter');
    await link.press('Enter');
    await page.waitForFunction(id => document.activeElement.id === id, name);
    // Native focus precedes LDS reflow. Let the pending resize and scroll
    // callbacks finish before a new history traversal can change the target.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  };
  const landed = name => page.waitForFunction(id => {
    const target = document.querySelector(':target');
    if (target?.id !== id) return false;
    const rect = target.getBoundingClientRect();
    return rect.top >= 0 && rect.bottom <= innerHeight;
  }, name);
  await go('章节2');
  await landed('章节2');
  await go('章节32');
  await landed('章节32');
  await page.goBack();
  await landed('章节2');
  await page.goForward();
  await landed('章节32');
  for (let i = 33; i <= 39; i++) {
    const id = '章节' + i;
    await page.evaluate(target => document.getElementById(target).scrollIntoView(), id);
    await page.waitForFunction(name => document.querySelector('nav [aria-current]')?.textContent === name, id);
  }
}

async function closedDetails(page) {
  // Exercise future #37 DOM without accepting raw author HTML or enabling configuration.
  const original = readFileSync(join(work, 'lesson.html'), 'utf8');
  const sample = original.replace('<h3 id="答案">', '<details><summary>展开</summary><h3 id="答案">')
    .replace('</article>', '</details></article>');
  for (const name of ['答案', '说明', '详情', '原件']) {
    const file = join(work, name + '.html');
    writeFileSync(file, sample);
    await page.goto(pathToFileURL(file).href + '#' + encodeURIComponent(name));
    await page.waitForFunction(id => {
      const target = document.getElementById(id);
      const rect = target.getBoundingClientRect();
      return target.closest('details').open && rect.height > 0 && rect.top >= 0 && rect.bottom <= innerHeight;
    }, name);
  }
}

async function nativeZoom() {
  // Headless shell has no extensions. Use full Chromium and a temporary, isolated test profile.
  const ext = join(work, 'zoom');
  mkdirSync(ext);
  writeFileSync(join(ext, 'manifest.json'), JSON.stringify({
    manifest_version: 3, name: 'Zoom test', version: '1.0', permissions: ['tabs'],
    background: { service_worker: 'worker.js' },
  }));
  writeFileSync(join(ext, 'worker.js'), '// Used only by the Playwright test.');
  const context = await chromium.launchPersistentContext('', {
    offline: true, channel: 'chromium', viewport: null,
    args: ['--window-size=640,760', '--disable-extensions-except=' + ext, '--load-extension=' + ext],
  });
  try {
    context.setDefaultTimeout(5000);
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
    const [page] = context.pages();
    await page.goto(url);
    const width = await page.evaluate(() => innerWidth);
    assert.equal(await worker.evaluate(async href => {
      const tab = (await chrome.tabs.query({})).find(tab => tab.url === href);
      await chrome.tabs.setZoom(tab.id, 2);
      return chrome.tabs.getZoom(tab.id);
    }, url), 2);
    await page.waitForFunction(before => Math.abs(innerWidth * 2 - before) <= 2, width);
    await content(page);
    assert.ok(await page.evaluate(before => Math.abs(innerWidth * 2 - before) <= 2, width));
    console.log('Native Chromium zoom 200%', width, '→', await page.evaluate(() => innerWidth));
  } finally {
    await context.close();
  }
}

try {
  build();
  const browser = await chromium.launch();
  try {
    for (const width of [1280, 390, 320]) {
      const page = await browser.newPage({ viewport: { width, height: 800 }, offline: true });
      page.setDefaultTimeout(4000);
      await content(page);
      await navigation(page);
      await closedDetails(page);
      if (width === 1280) await collapsedNavigation(page);
      console.log('Shell, history, keyboard and closed details passed', browser.version(), width);
      await page.close();
    }
  } finally {
    await browser.close();
  }
  await nativeZoom();
} finally {
  rmSync(work, { recursive: true, force: true });
}
