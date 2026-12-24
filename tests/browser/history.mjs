import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

// F01: opening three long disclosures changes the absolute position of
// the last heading. Reload restores the URL but not the other disclosures.
const root = mkdtempSync(join(tmpdir(), 'history-'));
const cli = fileURLToPath(new URL('../../dist/cli.js', import.meta.url));
const names = ['验收题', '讲义', '证据'];
const settle = page => page.evaluate(() => new Promise(resolve =>
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));

async function landed(page, title, step) {
  await settle(page);
  assert.deepEqual(await page.evaluate(() => {
    const heading = document.querySelector(':target');
    const box = heading?.getBoundingClientRect();
    return [heading?.id, document.activeElement.id, box?.height > 0 && box.top >= 0 && box.bottom <= innerHeight];
  }), [title, title, true], step);
}

async function verify(browser, url, width) {
  const page = await browser.newPage({ offline: true, reducedMotion: 'reduce', viewport: { width, height: 640 } });
  page.setDefaultTimeout(5000);
  await page.goto(url);
  for (const title of names) {
    const link = page.locator('nav').getByText(title, { exact: true });
    if (!await link.isVisible()) await page.locator('.lds-toc summary').click();
    await link.click();
    await landed(page, title, 'TOC');
  }
  await page.goBack();
  await landed(page, names[1], 'back');
  await page.goForward();
  await landed(page, names[2], 'forward');
  await page.reload();
  await landed(page, names[2], 'reload');
  await page.keyboard.press('Tab');
  await settle(page);
  assert.equal(await page.evaluate(() => document.activeElement.textContent), '回看');
  await page.evaluate(() => scrollBy(0, 900));
  await settle(page);
  assert.ok(await page.evaluate(() => document.querySelector(':target').getBoundingClientRect().bottom < 0));
  await page.close();
}

try {
  writeFileSync(join(root, 'lesson.md'), ['# 阅读', ...names.map(title =>
    '## ' + title + '\n\n[回看](#验收题)' + '\n\n阅读内容。'.repeat(70))].join('\n\n'));
  writeFileSync(join(root, 'render.json'), JSON.stringify({ collapse: names.map(title => ({ section: [title] })) }));
  const browser = await chromium.launch();
  try {
    for (const mode of ['single', 'directory']) {
      for (const enhanced of [false, true]) {
        const out = (enhanced ? 'enhanced' : 'plain') + (mode === 'single' ? '.html' : '');
        execFileSync(process.execPath, [cli, 'build', 'lesson.md', '--mode', mode, '-o', out,
          ...(enhanced ? ['--render', 'render.json'] : [])], { cwd: root });
        const url = pathToFileURL(join(root, out, mode === 'directory' ? 'index.html' : '')).href;
        for (const width of [320, 1440]) {
          await verify(browser, url, width);
          console.log('F01 passed', browser.version(), mode, { enhanced, width });
        }
      }
    }
  } finally {
    await browser.close();
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}
