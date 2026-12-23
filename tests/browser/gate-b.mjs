import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, firefox, webkit } from 'playwright';

const git = (...args) => execFileSync('git', args);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const cli = fileURLToPath(new URL('../../dist/cli.js', import.meta.url));
const fixtures = new URL('../fixtures/gate-b/', import.meta.url);
const courses = JSON.parse(readFileSync(new URL('courses.json', fixtures)));
const work = mkdtempSync(join(tmpdir(), 'toolkit-b-'));
const artifacts = process.env.BROWSER_ARTIFACTS || tmpdir();
mkdirSync(artifacts, { recursive: true });
const evidence = mkdtempSync(join(artifacts, 'gate-b-'));
const report = { sha: git('rev-parse', 'HEAD').toString().trim(), dirty: !!git('status', '--porcelain').length,
  command: process.argv.slice(1), node: process.version, builds: [], runs: [] };

function build(name, course) {
  const dir = join(work, name);
  const downloads = new Map();
  const input = course?.input ?? 'lesson.md';
  if (course) {
    for (const [file, hash] of Object.entries(course.files)) {
      const data = git('-C', join(process.env.COURSE_REPOS, name), 'show', course.sha + ':' + file);
      assert.equal(digest(data), hash, file);
      mkdirSync(dirname(join(dir, file)), { recursive: true });
      writeFileSync(join(dir, file), data);
      if (!file.endsWith('.svg') && file !== input) downloads.set(basename(file), hash);
    }
  } else {
    cpSync(fixtures, dir, { recursive: true });
    downloads.set('记录.txt', digest(readFileSync(join(dir, '记录.txt'))));
  }
  const args = [input, '--resource-root', '.', '--json'];
  const run = command => JSON.parse(execFileSync(process.execPath, [cli, command, ...args], { cwd: dir }));
  const check = run('check');
  const first = run('build');
  const hash = digest(readFileSync(first.output));
  const second = run('build');
  assert.deepEqual(check.diagnostics, first.diagnostics);
  assert.equal(check.bytes, first.bytes);
  assert.equal(digest(readFileSync(second.output)), hash);
  const moved = join(work, name + ' 移动.html');
  renameSync(second.output, moved);
  rmSync(dir, { recursive: true });
  report.builds.push({ name, input, args, bytes: first.bytes, hash, check, sources: course?.sha });
  return { name, url: pathToFileURL(moved).href, downloads };
}

async function inspect(browser, lesson, width, javaScriptEnabled) {
  const { name, url, downloads } = lesson;
  const engine = browser.browserType().name();
  const context = await browser.newContext({ viewport: { width, height: 800 }, javaScriptEnabled,
    offline: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const run = { name, engine, version: browser.version(), width, javaScriptEnabled, errors: [],
    expected: { images: name === 'demo' ? 3 : 2, downloads: downloads.size, answer: '参考答案' } };
  report.runs.push(run);
  page.on('pageerror', error => run.errors.push(error.message));
  page.on('request', req => {
    if (req.url().split('#')[0] !== url && !/^(data|blob):/.test(req.url())) run.errors.push(req.url());
  });
  try {
    await page.goto(url + '#' + encodeURIComponent('参考答案'));
    // Firefox with scripts disabled does not run page-side animation-frame polling.
    const target = page.locator('h2:target');
    const deadline = Date.now() + 5000;
    do {
      run.landing = await target.boundingBox();
      if (run.landing && run.landing.y >= 0 && run.landing.y + run.landing.height <= 800) break;
      await new Promise(resolve => setTimeout(resolve, 50));
    } while (Date.now() < deadline);
    assert.ok(run.landing && run.landing.y >= 0 && run.landing.y + run.landing.height <= 800,
      JSON.stringify(run.landing));
    run.actual = await page.evaluate(() => ({
      images: [...document.querySelectorAll('main img')].filter(i => i.complete && i.naturalWidth && i.width).length,
      downloads: document.querySelectorAll('a[download]').length, answer: document.querySelector('h2:target').innerText,
    }));
    assert.deepEqual(run.actual, run.expected);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.ok(await page.locator('main').innerText().then(text => text.includes(
      name === 'demo' ? '以提交记录为准' : name === 'mini-agent-runtime' ? '把动词交还给正确的人' : '初判与图')));
    if (name === 'demo') {
      assert.ok(await page.locator('pre code span[style]').count());
      assert.equal(await page.locator('pre').count(), 1);
    } else {
      assert.ok(await page.locator('nav a').count() >= 18);
    }
    if (engine === 'chromium') {
      for (const [filename, hash] of downloads) {
        const link = page.locator('a[download="' + filename + '"]');
        const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
        assert.equal(download.suggestedFilename(), filename);
        assert.equal(digest(readFileSync(await download.path())), hash);
      }
    }
    assert.deepEqual(run.errors, []);
    run.passed = true;
  } catch (error) {
    run.failure = error.message;
    process.exitCode = 1;
    console.error(name, engine, width, javaScriptEnabled, error.message);
  } finally {
    await page.screenshot({ timeout: 60_000, path: join(evidence, [name, engine, width, javaScriptEnabled].join('-') + '.png'), fullPage: true });
    await context.close();
  }
}

console.log('Gate B', evidence);
try {
  const lessons = [build('demo')];
  if (process.env.COURSE_REPOS) {
    for (const entry of Object.entries(courses)) lessons.push(build(...entry));
  } else console.log('COURSE_REPOS unset. Frozen course checks omitted.');
  for (const engine of process.argv.includes('--matrix') ? [chromium, firefox, webkit] : [chromium]) {
    const browser = await engine.launch();
    try {
      for (const lesson of lessons) {
        for (const enabled of [true, false]) await inspect(browser, lesson, enabled ? 1280 : 390, enabled);
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  writeFileSync(join(evidence, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  rmSync(work, { recursive: true, force: true });
}
