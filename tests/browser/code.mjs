import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const work = mkdtempSync(join(tmpdir(), 'toolkit-code-'));
const cli = fileURLToPath(new URL('../../dist/cli.js', import.meta.url));
const cases = [
  ['go', '\t// 中文\n\nfunc main() { println("' + 'ABC'.repeat(48) + '") }  \n'],
  ['rust', 'fn main() {}'],
  ['sql', 'SELECT * FROM t;'],
  ['bash', 'echo "$USER"'],
  ['json', '{"键": "值"}'],
  ['xyzabc', '  <script>throw 42</script>\t&'],
  ['', '\t未标语言'],
  [null, '缩进代码\n\t第二行'],
];

function build(name, markdown) {
  writeFileSync(join(work, name + '.md'), markdown.replaceAll('\n', '\r\n'));
  const start = performance.now();
  execFileSync(process.execPath, [cli, 'build', name + '.md'], { cwd: work });
  const output = join(work, name + '.html');
  console.log(name, Math.round(performance.now() - start), 'ms', statSync(output).size, 'bytes');
  return pathToFileURL(output).href;
}

function minimumContrast() {
  function luminance(rgb) {
    const [r, g, b] = rgb.match(/\d+/g).map(Number).map(c => c / 255)
      .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  return Math.min(...Array.from(document.querySelectorAll('pre code, pre span[style]'), token => {
    const fg = luminance(getComputedStyle(token).color);
    const bg = luminance(getComputedStyle(token.closest('pre')).backgroundColor);
    return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
  }));
}

async function verify(browser, url, javaScriptEnabled) {
  const context = await browser.newContext({
    offline: true, javaScriptEnabled, viewport: { width: 320, height: 800 },
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  await page.goto(url);
  const blocks = page.locator('.ltk-code');
  assert.equal(await blocks.count(), cases.length);
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    const ratio = await page.evaluate(minimumContrast);
    console.log({ javaScriptEnabled, colorScheme, minimumContrast: ratio });
    assert.ok(ratio >= 4.5);
  }
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  assert.ok(await blocks.first().locator('pre').evaluate(el => el.scrollWidth > el.clientWidth));
  for (const [i, [label, source]] of cases.entries()) {
    const block = blocks.nth(i);
    assert.equal(await block.locator('.ltk-code-language').textContent(), label || '纯文本');
    assert.equal(await block.locator('pre code').textContent(), source);
    if (!javaScriptEnabled) {
      assert.equal(await block.locator('button').count(), 0);
      continue;
    }
    const wrap = block.getByRole('button', { name: '换行' });
    const copy = block.locator('button').last();
    assert.equal(await wrap.getAttribute('aria-pressed'), 'false');
    for (const wrapped of [false, true]) {
      if (wrapped) await wrap.press('Space');
      assert.equal(await wrap.getAttribute('aria-pressed'), String(wrapped));
      const pre = block.locator('pre');
      assert.equal(await pre.evaluate(el => getComputedStyle(el).whiteSpace), wrapped ? 'pre-wrap' : 'pre');
      if (wrapped) assert.ok(await pre.evaluate(el => el.scrollWidth <= el.clientWidth));
      await page.evaluate(() => navigator.clipboard.writeText('sentinel'));
      await copy.press('Enter');
      await block.getByText('已复制').waitFor();
      await page.waitForFunction(async expected => await navigator.clipboard.readText() === expected, source);
    }
  }
  await context.close();
}

let browser;
try {
  const lesson = cases.map(([lang, value]) => lang === null ? value.replace(/^/gm, '    ') :
    '~~~' + lang + '\n' + value + '\n~~~').join('\n\n');
  build('baseline', lesson.replace(/^~~~.+$/gm, '~~~'));
  const url = build('highlight', lesson);
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  for (const enabled of [true, false]) await verify(browser, url, enabled);
} finally {
  await browser?.close();
  rmSync(work, { recursive: true, force: true });
}
