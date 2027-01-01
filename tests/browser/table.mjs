import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tableEdgeCues, tableEdgeFixture, tableEdgeOverflow } from '../fixtures/tables/edges.mjs';

export function buildTablePages(work, cli) {
  copyFileSync(new URL('../fixtures/tables/lesson.md', import.meta.url), join(work, 'tables.md'));
  writeFileSync(join(work, 'table-render.json'), JSON.stringify({ collapse: [{ section: ['表格试读'] }] }));
  writeFileSync(join(work, 'table-shortcut.json'), JSON.stringify({
    collapse: [{ section: ['表格试读'], inToc: false, shortcutLabel: '打开折叠表格' }],
  }));
  const pages = [];
  for (const [kind, config] of [['plain'], ['enhanced', 'table-render.json'], ['shortcut', 'table-shortcut.json']]) {
    const render = config ? ['--render', config] : [];
    for (const mode of ['single', 'directory']) {
      execFileSync(process.execPath, [cli, 'check', 'tables.md', ...render, '--mode', mode], { cwd: work });
      const name = `tables-${kind}-${mode}`;
      const output = mode === 'single' ? name + '.html' : name;
      execFileSync(process.execPath, [cli, 'build', 'tables.md', ...render, '--mode', mode, '-o', output], { cwd: work });
      pages.push({
        name,
        href: pathToFileURL(join(work, output, ...(mode === 'directory' ? ['index.html'] : []))).href,
      });
    }
  }
  return pages;
}

async function tableKeyboard(page, region, label) {
  const before = page.getByRole('link', { name: label + '前', exact: true });
  const after = page.getByRole('link', { name: label + '后', exact: true });
  await before.focus();
  await page.keyboard.press('Tab');
  assert.ok(await region.evaluate(node => node === document.activeElement && node.matches(':focus-visible') &&
    getComputedStyle(node).outlineStyle !== 'none'));
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(node => node.scrollLeft > 0, await region.elementHandle());
  for (let press = 0; press < 26; press++) {
    await page.keyboard.press('ArrowRight');
  }
  // Arrow keys scroll asynchronously. Rounded scroll metrics can reach their
  // tolerance a frame before the fractional cell bounds are fully in view.
  const reached = await page.waitForFunction(node => {
    if (node.scrollLeft + node.clientWidth < node.scrollWidth - 1.5) return false;
    const bounds = node.getBoundingClientRect();
    const cell = node.querySelector('tbody tr:last-child td:last-child').getBoundingClientRect();
    const lastColumnVisible = cell.left >= bounds.left - 1 && cell.right <= bounds.right + 1;
    return lastColumnVisible && { scroll: node.scrollLeft, maximum: node.scrollWidth - node.clientWidth,
      lastColumnVisible, documentScroll: scrollX };
  }, await region.elementHandle());
  const position = await reached.jsonValue();
  await reached.dispose();
  assert.ok(position.lastColumnVisible);
  assert.equal(position.documentScroll, 0);
  await page.keyboard.press('Tab');
  assert.ok(await after.evaluate(node => node === document.activeElement));
  await page.keyboard.press('Shift+Tab');
  assert.ok(await region.evaluate(node => node === document.activeElement));
  await page.keyboard.press('Shift+Tab');
  assert.ok(await before.evaluate(node => node === document.activeElement));
  return position;
}

export async function testTableEdges(browser, work, cli) {
  writeFileSync(join(work, 'table-edges.md'), tableEdgeFixture);
  execFileSync(process.execPath, [cli, 'check', 'table-edges.md'], { cwd: work });
  execFileSync(process.execPath, [cli, 'build', 'table-edges.md'], { cwd: work });
  execFileSync(process.execPath, [cli, 'build', 'table-edges.md', '--mode', 'directory', '-o', 'table-edges'], { cwd: work });
  const page = await browser.newPage({ offline: true, javaScriptEnabled: false, viewport: { width: 320, height: 720 } });
  try {
    for (const file of ['table-edges.html', 'table-edges/index.html']) {
      await page.goto(pathToFileURL(join(work, file)).href);
      const geometry = await page.getByRole('region', { name: '表格', exact: true }).evaluateAll(regions => ({
        viewport: innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        rows: regions.map(region => {
          const cue = document.getElementById(region.getAttribute('aria-describedby') ?? '');
          return {
            clientWidth: region.clientWidth, scrollWidth: region.scrollWidth,
            cue: cue === region.nextElementSibling && cue?.matches('.lds-scroll-cue') &&
              cue.getBoundingClientRect().height > 0 ? cue.id : null,
          };
        }),
      }));
      assert.equal(geometry.documentWidth, geometry.viewport);
      geometry.rows.forEach(({ clientWidth, scrollWidth, cue }, index) => {
        const overflow = scrollWidth > clientWidth;
        const expected = tableEdgeOverflow[index];
        const label = `${file} table ${index + 1} (${scrollWidth}/${clientWidth}px)`;
        if (expected !== 'font-dependent') assert.equal(overflow, expected, label);
        if (overflow) assert.ok(cue, `${label} needs a visible scroll cue`);
      });
      assert.deepEqual(geometry.rows.map(({ cue }) => cue),
        tableEdgeCues.map((needed, index) => needed ? `toolkit:table-cue-${index + 1}` : null));
      console.log(JSON.stringify({ label: 'table-edges-static-320', file, browser: browser.version(), ...geometry }));
    }
  } finally {
    await page.close();
  }
}

export async function tables(page, href, label, capture = false, javaScriptEnabled = true) {
  await page.goto(href);
  assert.equal(await page.evaluate(() => location.protocol), 'file:');
  const disclosure = page.locator('article details.ltk-section > summary');
  const shortcut = page.getByRole('link', { name: '打开折叠表格', exact: true });
  if (await shortcut.count()) {
    assert.equal(await page.getByRole('region', { name: '表格', exact: true }).count(), 0);
    assert.equal(await page.locator('.lds-toc a').filter({ hasText: '表格试读' }).count(), 0);
    await shortcut.press('Enter');
    await page.waitForURL(href + '#' + encodeURIComponent('toolkit:section:表格试读'));
    assert.equal(await disclosure.getAttribute('id'), 'toolkit:section:表格试读');
    if (javaScriptEnabled) {
      await page.locator('article details.ltk-section[open] > summary:focus').waitFor();
    } else {
      assert.equal(await disclosure.evaluate(node => node.parentElement.open), false);
      await disclosure.press('Enter');
    }
  } else if (await disclosure.count()) await disclosure.press('Enter');

  const summary = page.locator('.lds-toc > summary');
  const center = () => page.locator('article').evaluate(node => {
    const box = node.getBoundingClientRect();
    return box.left + box.width / 2;
  });
  const before = await center();
  if (await summary.isVisible()) {
    const open = await summary.evaluate(node => node.parentElement.open);
    await summary.press('Space');
    assert.equal(await summary.evaluate(node => node.parentElement.open), !open);
    assert.ok(Math.abs(await center() - before) <= 1, 'table must not move the reading axis');
    await summary.press('Space');
  }

  const regions = page.getByRole('region', { name: '表格', exact: true });
  const geometry = await regions.evaluateAll(nodes => ({
    viewport: innerWidth,
    documentWidth: document.documentElement.scrollWidth,
    tables: nodes.map(node => {
      const ids = (node.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
      const cues = ids.flatMap(id => [...document.querySelectorAll('[id]')].filter(element => element.id === id));
      return { clientWidth: node.clientWidth, scrollWidth: node.scrollWidth, ids,
        cueVisible: cues.length === 1 && cues[0] === node.nextElementSibling &&
          cues[0].classList.contains('lds-scroll-cue') && cues[0].getBoundingClientRect().height > 0,
        cueText: cues[0]?.textContent,
        headers: [...node.querySelectorAll('thead th')].map(th => th.getAttribute('scope')),
      };
    }),
  }));
  assert.equal(geometry.documentWidth, geometry.viewport);
  assert.ok(Math.abs(await center() - before) <= 1);
  assert.deepEqual(geometry.tables.map(table => table.ids),
    [['toolkit:table-cue-1'], [], ['toolkit:table-cue-3'], ['toolkit:table-cue-4']]);
  assert.deepEqual(geometry.tables.map(table => table.cueVisible), [true, false, true, true]);
  for (const index of [0, 2, 3]) assert.match(geometry.tables[index].cueText, /超出显示区域时可横向滚动.*方向键/);
  assert.deepEqual(geometry.tables.map(table => table.headers.length), [6, 2, 2, 5]);
  assert.ok(geometry.tables.every(table => table.headers.every(scope => scope === 'col')));
  const [wide, short, few, five] = geometry.tables;
  assert.equal(short.scrollWidth, short.clientWidth);
  if (geometry.viewport <= 390) {
    assert.ok(wide.scrollWidth > wide.clientWidth);
    assert.ok(few.scrollWidth > few.clientWidth);
  }
  if (geometry.viewport >= 768) assert.equal(five.scrollWidth, five.clientWidth);

  const keyboard = {};
  for (const [index, name] of [[0, '六列'], [2, '少列']]) {
    const { clientWidth, scrollWidth } = geometry.tables[index];
    if (scrollWidth > clientWidth) keyboard[name] = await tableKeyboard(page, regions.nth(index), name);
  }
  if (capture && process.env.BROWSER_ARTIFACTS) {
    mkdirSync(process.env.BROWSER_ARTIFACTS, { recursive: true });
    await regions.first().screenshot({ path: join(process.env.BROWSER_ARTIFACTS, label + '.png') });
  }
  console.log(JSON.stringify({ label, center: before, ...geometry, keyboard }));
}
