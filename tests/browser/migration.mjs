import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { visit } from 'unist-util-visit';
import { toString } from 'mdast-util-to-string';
import { convertMarkdown, parseMarkdown } from '../../dist/markdown.js';

const cli = fileURLToPath(new URL('../../dist/cli.js', import.meta.url));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = readFileSync(new URL('../fixtures/migration/baselines.sha256.json', import.meta.url));
// Identical to history/pre-typescript:docs/m0-a/baselines.sha256.json.
assert.equal(digest(manifest), '159b03de8e6ce9cb486c191870a52a2c846cbba6639805dc827ca2fa6ebfc4d0');
const locks = JSON.parse(manifest);
const repositories = { mar: 'mini-agent-runtime', mbi: 'modern-backend-infrastructure' };
const filter = process.argv[2];
if (process.argv.length > 3 || (filter && !['note', ...Object.keys(repositories)].includes(filter))) {
  throw Error('Usage: node tests/browser/migration.mjs [note|mar|mbi]');
}
if (filter !== 'note' && !process.env.COURSE_REPOS) throw Error('Set COURSE_REPOS to the parent of both frozen repositories');
const artifacts = process.env.BROWSER_ARTIFACTS || tmpdir();
mkdirSync(artifacts, { recursive: true });
const evidence = mkdtempSync(join(artifacts, 'migration-'));
const work = mkdtempSync(join(artifacts, 'migration-work-'));
const report = {
  sha: execFileSync('git', ['rev-parse', 'HEAD']).toString().trim(),
  dirty: !!execFileSync('git', ['status', '--porcelain']).length,
  command: process.argv.slice(1), node: process.version, manifest: digest(manifest),
  nativeNewLesson: '未提供真实新课，未验', courses: [],
};

function snapshot(repo, record) {
  const commits = locks[repo];
  // Additional MBI course runtime, pinned separately from the historical inventory.
  if (repo === repositories.mbi) {
    const build = Object.keys(commits).find(key => key.startsWith('80f12546'));
    commits[build]['templates/lesson/scripts/markdown-workbench.js'] =
      '84060a654bc22f31ce6f35f21ebbb5a522f9c2eed52c7f6d0f0ce4fe5da4313f';
  }
  const verified = new Map();
  for (const [sha, files] of Object.entries(commits)) {
    for (const [file, expected] of Object.entries(files)) {
      const key = sha + ':' + file;
      const data = execFileSync('git', ['-C', join(process.env.COURSE_REPOS, repo), 'show', key],
        { maxBuffer: 64 * 1024 * 1024 });
      assert.equal(digest(data), expected, key);
      verified.set(key, data);
    }
  }
  record.sources = commits;
  const [key, bytes] = [...verified].find(([key]) => key.endsWith('/baseline.json'));
  const audit = key.split(':')[0];
  const baseline = JSON.parse(bytes);
  const { sourceCommit, sourcePath, buildCommit, previewPath, vendorSha256 } = baseline;
  assert.ok(Object.hasOwn(commits, buildCommit));
  assert.equal(commits[sourceCommit][sourcePath], baseline.sourceSha256);
  assert.equal(commits[audit][previewPath], baseline.htmlSha256);
  assert.equal(vendorSha256, locks.LDS.release['learning-design-system-0.3.0.zip']);
  assert.ok(Object.values(commits[audit]).includes(vendorSha256));
  record.baseline = baseline;
  return (prefix, file) => {
    const matches = Object.keys(commits).filter(sha => sha.startsWith(prefix));
    assert.equal(matches.length, 1, prefix);
    const key = matches[0] + ':' + file;
    assert.ok(verified.has(key), key);
    return Buffer.from(verified.get(key));
  };
}

function build(root, input, render, mode, record) {
  const args = [input, '--mode', mode, '--resource-root', '.', '--json'];
  if (render) args.push('--render', render);
  const destination = mode === 'single' ? 'preview.html' : 'preview';
  const start = performance.now();
  const run = (command, ...extra) => {
    try {
      return JSON.parse(execFileSync(process.execPath, [cli, command, ...args, ...extra], { cwd: root }));
    } catch (error) {
      throw new Error(error.stdout?.toString() || error.message);
    }
  };
  const check = run('check');
  const buildStart = performance.now();
  const built = run('build', '-o', destination);
  assert.deepEqual(built.diagnostics, check.diagnostics);
  assert.equal(built.bytes, check.bytes);
  const moved = join(evidence, record.name + '-' + (render ? '增强' : '普通') + '-' + destination);
  renameSync(built.output, moved);
  const entry = mode === 'single' ? moved : join(moved, 'index.html');
  const inventory = mode === 'directory' ? JSON.parse(readFileSync(join(moved, '.learning-toolkit.json'))).files : undefined;
  record.builds.push({ args, inventory, checkMs: Math.round(buildStart - start), buildMs: Math.round(performance.now() - buildStart),
    bytes: built.bytes, sha256: digest(readFileSync(entry)), diagnostics: built.diagnostics });
  return pathToFileURL(entry).href;
}

async function checkPage({ browser, url, mode, enabled, verify, read, root, record, expected, enhanced }) {
  const viewport = { width: enabled ? 1280 : 390, height: 800 };
  const context = await browser.newContext({ viewport, offline: true, javaScriptEnabled: enabled, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  const run = { mode, enabled, enhanced, viewport, errors: [] };
  record.runs.push(run);
  page.on('pageerror', e => run.errors.push(e.message));
  context.on('request', req => {
    const target = req.url().split('#')[0];
    if (target !== url && !/^(data|blob):/.test(target) &&
        !(mode === 'directory' && target.startsWith(new URL('assets/', url).href))) run.errors.push(target);
  });
  page.on('requestfailed', req => run.errors.push(req.url()));
  try {
    await page.goto(url);
    const content = await page.locator('article').evaluate(article => {
      const copy = article.cloneNode(true);
      copy.querySelectorAll('summary,.ltk-preview,.ltk-code-tools,[data-workbench]').forEach(el => el.remove());
      return {
        headings: [...copy.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => h.id),
        text: copy.textContent.replace(/\s+/g, ' ').trim(),
        code: [...copy.querySelectorAll('pre code')].map(el => el.textContent),
        downloads: [...copy.querySelectorAll('a[download]')].map(a => [a.download, a.href]),
      };
    });
    assert.deepEqual(content.headings, expected.headings);
    assert.deepEqual(content.code, expected.code);
    // Compare against the Markdown itself, including closed disclosure bodies.
    let start = 0;
    for (const block of expected.blocks) {
      const found = content.text.indexOf(block, start);
      assert.ok(found >= 0, 'Missing or reordered text: ' + block.slice(0, 90));
      start = found + block.length;
    }
    const images = await page.locator('article img').evaluateAll(items => items.map(img => img.src));
    run.images = images.map(src => digest(src.startsWith('data:')
      ? Buffer.from(src.split(',')[1], 'base64') : readFileSync(fileURLToPath(src))));
    assert.deepEqual(run.images, expected.images);
    run.bodySha256 = digest(content.text);
    record.bodySha256 ??= run.bodySha256;
    assert.equal(run.bodySha256, record.bodySha256, 'Static body changed with mode, configuration or scripts');
    const downloads = content.downloads.map(([name, href]) => {
      assert.match(href, /^data:application\/octet-stream;base64,/);
      return name + ':' + digest(Buffer.from(href.split(',')[1], 'base64'));
    }).sort();
    assert.deepEqual(downloads, expected.downloads);
    run.downloads = downloads.length;
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
      [...document.images].every(i => i.complete && i.naturalWidth > 0)));
    if (enhanced) run.lesson = await verify({ page, mode, enabled, read, root, evidence });
    else assert.equal(await page.locator('.ltk-section,.ltk-preview,[data-workbench]').count(), 0);
    assert.deepEqual(run.errors, []);
    run.passed = true;
  } finally {
    await page.screenshot({ path: join(evidence, [record.name, mode, enhanced, enabled].join('-') + '.png') });
    await context.close();
  }
}

async function lesson(browser, name) {
  const root = join(work, name);
  mkdirSync(root);
  const record = { name, builds: [], runs: [] };
  report.courses.push(record);
  const start = performance.now();
  let input, render, read, verify;
  if (name === 'note') {
    input = '版本恢复笔记.md';
    writeFileSync(join(root, input), readFileSync(new URL('../../docs/history.md', import.meta.url)));
    writeFileSync(join(root, 'render.json'), '{broken');
  } else {
    read = snapshot(repositories[name], record);
    const module = await import('./' + name + '.mjs');
    ({ input, render, changes: record.changes } = await module.prepare({ root, read }));
    assert.ok(input && render);
    verify = module.verify;
  }
  record.prepareMs = Math.round(performance.now() - start);
  const source = readFileSync(join(root, input), 'utf8');
  record.inputSha256 = digest(source);
  if (render) {
    // Additions may extend lines but must not displace or remove the original lesson.
    const { sourceCommit, sourcePath } = record.baseline;
    const original = read(sourceCommit, sourcePath).toString().split('\n');
    const lines = source.split('\n');
    let cursor = 0;
    for (const [index, line] of original.entries()) {
      if (!line.trim()) continue;
      const expected = name === 'mbi' && index === 10 ? line.replace('标出两笔事务', '标出入口等待、取消与两笔事务') : line;
      while (cursor < lines.length && !lines[cursor].startsWith(expected)) cursor++;
      assert.ok(cursor++ < lines.length, name + ': missing or reordered source line ' + (index + 1));
    }
    record.sourceLines = original.length;
    const config = readFileSync(join(root, render));
    record.renderSha256 = digest(config);
    writeFileSync(join(evidence, name + '.md'), source);
    writeFileSync(join(evidence, name + '.render.json'), config);
  }
  const doc = convertMarkdown(source, input);
  const blocks = [];
  visit(parseMarkdown(source), ['paragraph', 'heading', 'tableCell', 'code'], node => {
    const value = toString(node, { includeImageAlt: false }).replace(/\s+/g, ' ').trim();
    if (value) blocks.push(value);
  });
  const expected = {
    blocks,
    images: doc.resources.filter(r => r.kind === 'image').map(r => digest(readFileSync(resolve(root, dirname(input), r.pathname)))),
    headings: doc.headings.map(h => h.id), code: doc.codes.map(c => c.value),
    downloads: doc.resources.filter(r => r.kind === 'link').map(r =>
      basename(r.pathname) + ':' + digest(readFileSync(resolve(root, dirname(input), r.pathname)))).sort(),
  };
  record.expected = { ...expected, blocks: blocks.length };
  for (const mode of ['single', 'directory']) {
    for (const config of render ? [undefined, render] : [undefined]) {
      const url = build(root, input, config, mode, record);
      for (const enabled of [true, false]) {
        await checkPage({ browser, url, mode, enabled, verify, read, root, record, expected, enhanced: !!config });
      }
    }
  }
}

console.log('Migration evidence', evidence);
try {
  const browser = await chromium.launch();
  report.chromium = browser.version();
  try {
    for (const name of filter ? [filter] : ['note', 'mar', 'mbi']) await lesson(browser, name);
  } finally {
    await browser.close();
  }
} finally {
  writeFileSync(join(evidence, 'report.json'), JSON.stringify(report, null, 2));
  rmSync(work, { recursive: true, force: true });
}
