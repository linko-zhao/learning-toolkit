import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const cli = fileURLToPath(new URL('../../dist/cli.js', import.meta.url));
const work = mkdtempSync(join(tmpdir(), 'toolkit-collapse-browser-'));
const selection = 'toolkit:section:补充说明';
const disclosure = '.ltk-section[data-section="补充说明"]';
const deepLinks = ['补充说明', '细节', '复算'];
const artifacts = process.env.BROWSER_ARTIFACTS;
const executablePath = process.env.CHROMIUM_PATH;

function build(mode, allExcluded) {
  const out = (allExcluded ? 'excluded' : 'with-toc') + (mode === 'single' ? '.html' : '');
  writeFileSync(join(work, 'render.json'), JSON.stringify({
    collapse: [
      { section: ['补充说明'], inToc: false, shortcutLabel: '打开补充说明' },
      { section: ['补充说明', '细节'] },
      ...(allExcluded ? [{ section: ['普通章节'], inToc: false }] : []),
    ],
    workbench: [{ resource: 'counter.json', script: 'counter.js' }],
  }));
  execFileSync(process.execPath, [cli, 'check', 'lesson.md', '--render', 'render.json', '--mode', mode], { cwd: work });
  execFileSync(process.execPath, [cli, 'build', 'lesson.md', '--render', 'render.json', '--mode', mode, '-o', out], { cwd: work });
  return pathToFileURL(mode === 'single' ? join(work, out) : join(work, out, 'index.html')).href;
}

async function state(page, id, step, focus = id, javaScriptEnabled = true) {
  const value = await page.evaluate(enabled => {
    function read() {
      const target = document.querySelector(':target');
      const rect = target?.getBoundingClientRect();
      return { id: target?.id, active: document.activeElement.id,
        visible: rect?.height > 0 && rect.top >= 0 && rect.top < innerHeight,
        top: rect?.top, y: scrollY,
        open: [...document.querySelectorAll('.ltk-section[open]')].map(item => item.dataset.section),
        current: [...document.querySelectorAll('.lds-toc [aria-current]')].map(link => link.textContent) };
    }
    return enabled ? new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(read())))) : read();
  }, javaScriptEnabled);
  console.log(step, JSON.stringify(value));
  assert.equal(value.id, id, step);
  if (focus !== null) assert.equal(value.active, focus, step);
  assert.ok(value.visible, step);
  return value;
}

function screenshot(page, name) {
  if (!artifacts) return;
  mkdirSync(artifacts, { recursive: true });
  return page.screenshot({ path: join(artifacts, 'collapse-' + name + '.png') });
}

async function verify(page, url, allExcluded, label) {
  await page.goto(url);
  const shortcut = page.getByRole('link', { name: '打开补充说明', exact: true });
  const summary = page.locator(disclosure + ' > summary');
  assert.equal(await page.locator('.lds-toc').count(), allExcluded ? 0 : 1);
  assert.equal(await page.locator('pre').count(), 0);
  assert.equal(await page.locator('.ltk-section[open]').count(), 0);
  const counter = page.getByRole('button', { name: '计数 0' });
  await counter.click();

  await shortcut.press('Enter');
  let value = await state(page, selection, label + ' shortcut Enter');
  assert.deepEqual(value.open, ['补充说明']);
  assert.equal(value.current.length, allExcluded ? 0 : 1);
  assert.equal(await shortcut.getAttribute('aria-current'), null);
  const historySize = await page.evaluate(() => history.length);
  await summary.press('Space');
  assert.equal(await page.locator(disclosure + '[open]').count(), 0);
  assert.equal(await summary.evaluate(node => node === document.activeElement), true);
  await shortcut.click();
  await state(page, selection, label + ' same shortcut');
  assert.equal(await page.evaluate(() => history.length), historySize);
  await screenshot(page, label + '-shortcut');

  await page.getByRole('link', { name: '章内原节', exact: true }).press('Enter');
  await state(page, deepLinks[0], label + ' old H2');
  await page.getByRole('link', { name: '章内细节', exact: true }).press('Enter');
  value = await state(page, deepLinks[1], label + ' old H3');
  assert.deepEqual(value.open, ['补充说明', '细节']);
  await page.goBack();
  await state(page, deepLinks[0], label + ' back H2');
  await page.goBack();
  await state(page, selection, label + ' back shortcut');
  await page.goForward();
  await state(page, deepLinks[0], label + ' forward H2');
  await page.goForward();
  await state(page, deepLinks[1], label + ' forward H3');
  assert.equal(await page.getByRole('button', { name: '计数 1' }).count(), 1);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  await page.reload();
  await state(page, deepLinks[1], label + ' reload H3');
  await page.locator(disclosure).evaluate(node => { node.open = false; });
  await page.waitForFunction(id => document.activeElement.id === id, selection);
  await screenshot(page, label + '-closed-focus');

  for (const id of deepLinks) {
    await page.goto('about:blank');
    await page.goto(url + '#' + encodeURIComponent(id));
    const landed = await state(page, id, label + ' open old ' + id, id === deepLinks[2] ? null : id);
    assert.ok(landed.open.includes('补充说明'));
    if (id !== deepLinks[0]) assert.ok(landed.open.includes('细节'));
  }
}

async function staticPage(page, url, label) {
  await page.goto(url);
  const shortcut = page.getByRole('link', { name: '打开补充说明', exact: true });
  const summary = page.locator(disclosure + ' > summary');
  await shortcut.press('Enter');
  await page.waitForURL(url + '#' + encodeURIComponent(selection));
  assert.deepEqual((await state(page, selection, label + ' static shortcut', null, false)).open, []);
  await summary.press('Space');
  assert.equal(await page.locator(disclosure + '[open]').count(), 1);
  assert.equal(await page.getByRole('heading', { name: '补充说明', exact: true }).isVisible(), true);
  await page.getByText('细节', { exact: true }).filter({ visible: true }).click();
  assert.equal(await page.getByRole('heading', { name: '复算', exact: true }).isVisible(), true);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await screenshot(page, label + '-static');
}

async function lateLayout(page, url, label, zoomedWidth) {
  await page.addInitScript(() => {
    addEventListener('pageshow', () => {
      requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => {
        const heading = document.querySelector('h2:target');
        if (!heading) return;
        const before = heading.getBoundingClientRect().top;
        document.documentElement.style.overflowAnchor = 'none';
        const spacer = document.createElement('div');
        spacer.style.height = '900px';
        document.querySelector('article').prepend(spacer);
        const after = heading.getBoundingClientRect().top;
        document.documentElement.dataset.lateLayout = JSON.stringify({ before, after, height: innerHeight });
      })));
    }, { once: true });
  });
  await page.goto('about:blank');
  await page.goto(url + '#' + encodeURIComponent(deepLinks[0]));
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-late-layout'));
  const moved = await page.evaluate(() => JSON.parse(document.documentElement.dataset.lateLayout));
  console.log(label + ' late layout displacement', JSON.stringify(moved));
  assert.ok(moved.after - moved.before >= 800 && moved.after >= moved.height);
  await page.waitForFunction(width => Math.abs(innerWidth - width) <= 1, zoomedWidth);
  await state(page, deepLinks[0], label + ' recover after late layout');
}

async function nativeZoom(url, mode, javaScriptEnabled) {
  const label = mode + (javaScriptEnabled ? '-js' : '-static') + '-native200';
  const extension = join(work, label);
  mkdirSync(extension);
  writeFileSync(join(extension, 'manifest.json'), JSON.stringify({
    manifest_version: 3, name: 'Zoom test', version: '1.0', permissions: ['tabs'],
    background: { service_worker: 'worker.js' },
  }));
  writeFileSync(join(extension, 'worker.js'), '// Used only by the Playwright test.');
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium', executablePath, viewport: null, offline: true, javaScriptEnabled, reducedMotion: 'reduce',
    args: ['--window-size=640,820', '--disable-extensions-except=' + extension, '--load-extension=' + extension],
  });
  try {
    context.setDefaultTimeout(20000);
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
    const [page] = context.pages();
    await page.goto(url);
    const before = await page.evaluate(() => innerWidth);
    assert.equal(await worker.evaluate(async href => {
      const tab = (await chrome.tabs.query({})).find(tab => tab.url === href);
      await chrome.tabs.setZoom(tab.id, 2);
      return chrome.tabs.getZoom(tab.id);
    }, url), 2);
    await page.waitForFunction(width => Math.abs(innerWidth * 2 - width) <= 2, before);
    console.log(label, await page.evaluate(() => navigator.userAgent), before, '→', await page.evaluate(() => innerWidth));
    if (javaScriptEnabled) {
      await verify(page, url, true, label);
      for (let i = 0; i < 8; i++) {
        await page.goto('about:blank');
        await page.goto(url + '#' + encodeURIComponent(deepLinks[0]));
        await page.waitForFunction(width => Math.abs(innerWidth * 2 - width) <= 2, before);
        const landed = await state(page, deepLinks[0], label + ' cold H2 ' + (i + 1));
        assert.ok(landed.open.includes(deepLinks[0]));
      }
      await lateLayout(page, url, label, before / 2);
    } else await staticPage(page, url, label);
    assert.ok(await page.evaluate(width => Math.abs(innerWidth * 2 - width) <= 2, before));
  } finally {
    await context.close();
  }
}

try {
  const padding = '\n\n' + '阅读内容和证据。\n\n'.repeat(40);
  writeFileSync(join(work, 'lesson.md'), [
    '# 折叠导航',
    '[原章](#补充说明) [原子节](#细节) [原后代](#复算)\n\n[计数数据](counter.json)' + padding,
    '## 补充说明', '[章内原节](#补充说明) [章内细节](#细节)',
    '### 细节', '子节内容',
    '#### 复算', padding,
    '## 普通章节', padding,
  ].join('\n\n'));
  writeFileSync(join(work, 'counter.json'), '{"count":0}');
  writeFileSync(join(work, 'counter.js'), `function mount(container, data) {
    const button = document.createElement('button');
    button.onclick = () => { button.textContent = '计数 ' + ++data.count; };
    button.textContent = '计数 ' + data.count;
    container.append(button);
  }`);

  const browser = await chromium.launch({ executablePath });
  console.log('Chromium', browser.version());
  try {
    for (const mode of ['single', 'directory']) {
      const url = build(mode, true);
      const withToc = build(mode, false);
      for (const width of [320, 1440]) {
        for (const allExcluded of [true, false]) {
          const page = await browser.newPage({ viewport: { width, height: 820 }, offline: true, reducedMotion: 'reduce' });
          page.setDefaultTimeout(20000);
          await verify(page, allExcluded ? url : withToc, allExcluded, mode + '-' + width + '-' + (allExcluded ? 'excluded' : 'with-toc'));
          await page.close();
        }
        const page = await browser.newPage({ viewport: { width, height: 820 }, offline: true, javaScriptEnabled: false });
        page.setDefaultTimeout(20000);
        await staticPage(page, url, mode + '-' + width);
        await page.close();
      }
      for (const enabled of [true, false]) await nativeZoom(url, mode, enabled);
    }
  } finally {
    await browser.close();
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
