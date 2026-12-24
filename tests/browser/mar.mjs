import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const source = '78be98ad43752c007767bf1e66d4d8bd3e09ab59';
const lesson = (read, file) => read('6de8d68', 'docs/course-v2/l01-candidate/' + file);
const bindings = (read, kind) => JSON.parse(lesson(read, 'render.json')).bindings.filter(b => b.kind === kind);
const scenarios = ['actual', 'changed', 'direct', 'other', 'duplicate', 'model-limit', 'tool-limit', 'cancel'];
const labels = ['A1', 'A2', 'B', 'C1', 'C2', 'D1', 'D2', 'E'];
const staticSteps = steps => steps.map(({ explanation, snapshot }, i) => i + ' · ' + explanation + '\n' + snapshot).join('\n');

function excerpts(read) {
  const prefix = 'https://github.com/linko-zhao/mini-agent-runtime/blob/' + source + '/';
  return bindings(read, 'source').map(({ target }, i) => {
    assert.ok(target.startsWith(prefix));
    const [, path, start, end] = target.slice(prefix.length).match(/^(.+\.go)#L(\d+)-L(\d+)$/);
    const original = read(source, path);
    // Slice bytes on LF boundaries, including any original CR and final LF.
    const lines = original.toString('latin1').match(/[^\n]*\n|[^\n]+$/g);
    assert.ok(1 <= +start && +start <= +end && +end <= lines.length);
    const bytes = Buffer.from(lines.slice(start - 1, +end).join(''), 'latin1');
    const resource = 'excerpts/' + String(i + 1).padStart(2, '0') + '.go';
    return { path, target, start, end, original, bytes, resource };
  });
}

export async function prepare({ root, read }) {
  function write(file, bytes) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), bytes);
  }
  for (const file of ['DESIGN.md', 'REVIEW.md', 'content.md', 'render.json']) write(file, lesson(read, file));
  const lines = lesson(read, 'content.md').toString().split('\n');
  const originals = new Set();
  const ranges = excerpts(read).map(({ path, target, start, end, original, bytes, resource }) => {
    const index = lines.findIndex(line => line.includes('(' + target + ')'));
    assert.ok(lines[index]?.includes('第 ' + start + '–' + end + ' 行'));
    write(resource, bytes);
    lines[index] += '\n\n[摘录 ' + path + ' L' + start + '–' + end + '](' + resource + ')';
    if (!originals.has(path)) {
      write('originals/' + path, original);
      originals.add(path);
      lines[index] += ' · [完整原件](originals/' + path + ')';
    }
    return { line: index + 1, target, resource, sha256: createHash('sha256').update(bytes).digest('hex') };
  });
  assert.deepEqual(ranges.map(r => r.line), [41, 45, 58, 60, 64, 96, 98, 108, 110, 122, 138, 142, 160]);
  assert.equal(originals.size, 7);
  const tests = ['architecture_test.go', 'cli_test.go', 'runtime_test.go'];
  for (const file of tests) {
    const path = 'integration/' + file;
    write('originals/' + path, read(source, path));
    lines[242] += '\n\n[完整测试 ' + file + '](originals/' + path + ')';
  }
  for (const file of ['history.svg', 'run.svg', 'golden.json']) write(file, lesson(read, file));
  for (const file of ['mar.js', 'mar.css']) copyFileSync(new URL('../fixtures/migration/' + file, import.meta.url), join(root, file));
  const workbench = bindings(read, 'workbench').map(({ target, adapter }, i) => {
    assert.equal(adapter, 'mar.scenario');
    assert.equal(target, scenarios[i] + '.json');
    const bytes = lesson(read, target);
    write(target, bytes);
    const answer = 282 + 2 * i;
    assert.ok(lines[answer].startsWith('**' + labels[i] + '。'));
    lines[answer] += '\n\n教学模拟步骤\n\n~~~text\n' + staticSteps(JSON.parse(bytes).steps) + '\n~~~';
    return { resource: target, script: 'mar.js', style: 'mar.css' };
  });
  assert.equal(workbench.length, 8);
  const collapse = ['随身讲义', '参考答案'].map(title => ({ section: [title] }));
  const preview = ranges.map(({ resource }) => ({ resource }));
  write('migrated.md', lines.join('\n'));
  write('migrated.json', JSON.stringify({ collapse, preview, workbench }, null, 2));
  return { input: 'migrated.md', render: 'migrated.json', changes: {
    source, ranges, originals: [...originals], tests,
    migration: '保留所有原文与远程出处，另链完整文件及 13 份行段。按标题折叠讲义与答案。在答案后补入每一步教学快照。',
    workbench: '以隔离课程模块替代 mar.scenario，以真实 JSON 驱动预测和回放。对照冻结 golden，不调用 Go 或真实模型。',
  } };
}

async function exercise(host, data, nextHost, checkTimer) {
  const { prediction, steps } = data;
  assert.equal(await host.locator('legend').textContent(), prediction.question);
  assert.deepEqual(await host.locator('label').allTextContents(), prediction.choices);
  const playback = host.locator('section > div');
  assert.ok(await playback.isHidden());
  for (const choice of [(prediction.answer + 1) % prediction.choices.length, prediction.answer]) {
    await host.locator('input').nth(choice).check();
    await host.getByText('检查预测', { exact: true }).click();
    const verdict = choice === prediction.answer ? '预测正确。' : '预测不正确。';
    assert.equal(await host.locator('output').textContent(), verdict + prediction.feedback[choice]);
  }
  const next = host.getByText('下一步', { exact: true });
  for (const [index, step] of steps.entries()) {
    if (index) await next.click();
    assert.equal(await host.locator('[role=status]').innerText(), step.explanation);
    assert.equal(await host.locator('pre').innerText(), step.snapshot);
  }
  assert.ok(await next.isDisabled());
  await host.getByText('上一步', { exact: true }).click();
  assert.equal(await host.locator('pre').innerText(), steps.at(-2).snapshot);
  await host.getByText('播放', { exact: true }).click();
  assert.ok(await host.getByText('暂停', { exact: true }).isVisible());
  await host.locator('select').selectOption(await nextHost.getAttribute('data-mar'));
  assert.ok(await nextHost.evaluate(el => document.activeElement === el));
  assert.ok(await host.getByText('播放', { exact: true }).isVisible());
  if (checkTimer) {
    // The control must stay paused beyond its 1750 ms playback interval.
    await new Promise(resolve => setTimeout(resolve, 1900));
    assert.equal(await host.locator('pre').innerText(), steps.at(-2).snapshot);
  }
  await host.getByText('复位', { exact: true }).click();
  assert.equal(await host.locator('input:checked').count(), 0);
  assert.ok(await playback.isHidden());
}

export async function verify({ page, enabled, read, root }) {
  const old = read('c51df8b', 'docs/acceptance/L01/v030/MAR-L01-LDS-0.3.0.html').toString();
  const headings = [...old.matchAll(/<h[123] id="(?!figure-)[^>]+>([^<]*)/g)].map(m => m[1]);
  assert.deepEqual(await page.locator('article :is(h1,h2,h3)').allTextContents(), headings);
  const markdown = lesson(read, 'content.md').toString();
  const figures = [...markdown.matchAll(/!\[(.+?)\]\(\w+\.svg "(.+?)"\)/g)];
  assert.deepEqual(await page.locator('figure figcaption').allTextContents(), figures.map(m => m[2]));
  assert.deepEqual(await page.locator('figure img').evaluateAll(imgs => imgs.map(i => i.alt)), figures.map(m => m[1]));
  const imageHashes = [];
  for (const [i, image] of (await page.locator('figure img').all()).entries()) {
    const src = await image.getAttribute('src');
    const bytes = src.startsWith('data:') ? Buffer.from(src.split(',')[1], 'base64') : readFileSync(new URL(src, page.url()));
    assert.ok(bytes.equals(lesson(read, ['history.svg', 'run.svg'][i])));
    imageHashes.push(createHash('sha256').update(bytes).digest('hex'));
  }
  const previews = await page.locator('.ltk-preview pre code').allTextContents();
  const links = await page.locator('article a').evaluateAll(as => as.map(a => a.href));
  const remote = links.filter(href => href.includes('/blob/' + source + '/'));
  assert.equal(remote.filter(href => href.includes('/integration/')).length, 10);
  for (const [i, { target, resource, bytes }] of excerpts(read).entries()) {
    assert.ok(remote.includes(target));
    assert.deepEqual(readFileSync(join(root, resource)), bytes);
    assert.equal(previews[i], bytes.toString());
  }
  assert.equal(previews.length, 13);
  for (const match of markdown.matchAll(/^```(sh|json).*\n([^]*?)\n```/gm)) {
    assert.equal(await page.locator('code.language-' + match[1]).textContent(), match[2]);
  }
  const answers = page.locator('.ltk-section').filter({ has: page.locator('#实验答案') });
  if (!await answers.evaluate(el => el.open)) await answers.locator('summary').click();
  const golden = JSON.parse(lesson(read, 'golden.json'));
  assert.equal(golden.sourceSha, source);
  const { observations } = golden;
  assert.deepEqual(observations.actual.events[0], observations.changed.events[0]);
  const frozen = [...old.matchAll(/data-mar-scenario="([^"]+)"/g)].map(m => JSON.parse(m[1].replaceAll('&quot;', '"').replaceAll('&amp;', '&')));
  const hosts = await page.locator('[data-mar]').all();
  assert.equal(hosts.length, enabled ? 8 : 0);
  const results = [];
  const expectedHistory = ['UPTF', 'UPTF', 'UF', 'U', 'UPT', 'U', 'UPT', 'U'];
  const expectedCounts = ['2/1', '2/1', '1/0', '1/0', '2/1', '1/0', '2/1', '1/1'];
  for (const [i, key] of scenarios.entries()) {
    const data = JSON.parse(lesson(read, key + '.json'));
    const { steps, prediction: { answer, feedback } } = data;
    assert.deepEqual({ answer, feedback, steps }, frozen[i]);
    const observation = observations[key];
    const { ModelAttempts, ToolAttempts, History, Final } = observation.result;
    const outcome = Final || (observation.is_budget ? 'ErrBudget' : observation.is_protocol ? 'ErrProtocol' : 'ErrCancelled');
    const counts = ModelAttempts + '/' + ToolAttempts;
    const history = History.map(m => m.call ? 'P' : ({ user: 'U', tool: 'T', assistant: 'F' })[m.role]).join('');
    assert.equal(history, expectedHistory[i]);
    assert.equal(counts, expectedCounts[i]);
    assert.ok(steps.at(-1).snapshot.includes(outcome) && steps.at(-1).snapshot.includes('M/T=' + counts));
    const paragraph = answers.locator('p').filter({ hasText: labels[i] + '。' }).first();
    assert.ok((await paragraph.innerText()).includes(outcome));
    assert.equal(await answers.locator('code.language-text').nth(i).textContent(), staticSteps(steps));
    if (enabled) await exercise(hosts[i], data, hosts[(i + 1) % hosts.length], i === 0);
    results.push({ key, counts, history, outcome, steps: steps.length, interactive: enabled });
  }
  return { headings, figures: figures.length, imageHashes, previews: previews.length, simulations: results };
}
