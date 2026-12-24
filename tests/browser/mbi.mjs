import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const source = '34ee260b';
const audit = '3672bded';
const folder = 'content/01A/';
const input = folder + 'content.md';
const render = folder + 'migrated.json';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const course = (read, name) => JSON.parse(read(source, folder + name + '.json'));
const ranges = { API: '27-209', DDL: '1-19', RUN: '15-181' };
const observation = [
  ['normal', 5, 3, [1, 1], '200 existing，order_id=101'],
  ['before', 6, 4, [0, 0], '200 created，order_id=202'],
  ['after', 6, 4, [1, 1], '200 existing，order_id=303'],
  ['unknown', 4, 3, [null, null], '跳过终态查询和第二次请求'],
  ['mismatch', 3, 2, [1, 0], 'order_id=404，却没有关联待办'],
];

export async function prepare({ root, read }) {
  function save(path, bytes) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), bytes);
  }
  const metadata = course(read, 'lesson-source');
  const { sources } = course(read, 'sources');
  for (const resource of metadata.resources) save(resource.path, read(source, resource.path));
  for (const name of ['lesson-source.json', 'render.json', 'review.md']) save(folder + name, read(source, folder + name));

  const lines = read(source, input).toString().split('\n');
  lines[10] = lines[10].replace('标出两笔事务', '标出入口等待、取消与两笔事务');
  const figures = metadata.resources.filter(item => item.path.endsWith('.svg'));
  for (const [i, item] of figures.entries()) {
    assert.ok(item.source_ids.every(id => sources.some(s => s.id === id)));
    lines[[14, 52][i]] += '\n\n图示来源（见来源索引）' + item.source_ids.join('、') + '。';
  }
  // Preserve the exercise before revealing the missing baseline and IDs in the answer.
  lines[132] += '\n\nL1 示例编号。按取证顺序看基线，新键 sku-01 × 1 → 200 created（101）→ 回看提交记录 commit_ok（101）→ 首轮 1 / 1（101）→ 同键 200 existing（101），仍为 1 / 1。甲重试创建 202，乙提交并查回 303，丁报告 404 号订单缺待办。';
  const originals = [];
  for (const [i, [id, range]] of Object.entries(ranges).entries()) {
    const entry = sources.find(s => s.id === id);
    assert.ok(entry.url.endsWith('#L' + range.replace('-', '-L')));
    const bytes = read(entry.revision, entry.path);
    assert.equal(digest(bytes), entry.sha256);
    assert.ok(read(source, entry.path).equals(bytes));
    lines[183 + 2 * i] += ' · [取证行 ' + range + '](' + entry.url + ')，预览与下载为完整文件。';
    originals.push({ id, range, path: entry.path, sha256: entry.sha256 });
  }
  save(input, lines.join('\n'));

  // Bring the frozen course player into the shadow root. Neither runtime runs at build time.
  const archive = join(root, 'lds.zip');
  writeFileSync(archive, read(audit, 'vendor/lds/learning-design-system-0.3.0.zip'));
  const asset = ext => execFileSync('unzip', ['-p', archive, 'workbench/workbench.' + ext], { encoding: 'utf8' });
  const player = read('80f12546', 'templates/lesson/scripts/markdown-workbench.js').toString();
  const mount = readFileSync(new URL('../fixtures/migration/mbi.js', import.meta.url), 'utf8');
  const lds = asset('js').replace('document.activeElement', 'scope.activeElement');
  const replay = player.replace('document.querySelectorAll', 'scope.querySelectorAll')
    .replace('document.getElementById', 'scope.getElementById');
  save(folder + 'orders.js', mount + '\nfunction initializeReplay(scope) {\nconst window = {};\n' + lds + '\n' + replay + '\n}');
  save(folder + 'orders.css', asset('css'));
  save(render, JSON.stringify({
    collapse: [{ section: ['参考答案'] }, { section: ['本课讲义'] }],
    preview: originals.map(({ path }) => ({ resource: '../../' + path })),
    workbench: [{ resource: 'replay.json', script: 'orders.js', style: 'orders.css' }],
  }, null, 2));
  return { input, render, changes: {
    additions: ['L11 入口等待和取消', 'L15、53 两图来源', 'L133 纸面基线及编号', 'L184–188 取证行段旁注'],
    retained: ['目标二、三与原始实验参数', '甲乙证据表、丙丁自由诊断和静态答案', '来源索引及完整工程下载'],
    excluded: ['kind、status、review 和知识节点管理', 'L2 未取得，L3 未执行'],
    workbench: '真实 MBI 课程脚本和 LDS 0.3.0 播放器改用局部作用域，按 replay.json 挂载。与旧页面对照数据和步骤，不要求控件像素相同。',
    playerSha256: digest(player), originals,
  } };
}

export async function verify({ page, enabled, read }) {
  const metadata = course(read, 'lesson-source');
  const original = read(source, input).toString();
  const { scenarios, prediction } = course(read, 'replay');
  const exercise = metadata.resources.find(item => item.id === 'diagnostic');
  assert.equal(exercise.run_level, 'L1');
  assert.equal(exercise.version, '1.2');
  assert.deepEqual(exercise.parameters, { route_ms: 600, client_ms: 1500, fault_wait_limit_ms: 2000, quantity: 1 });
  assert.deepEqual(exercise.expected_observations, [
    '基线及时创建，首次 1 / 1', '甲确认回滚后 0 / 0', '乙确认提交后 1 / 1', '丙缺失确认，不能判零', '丁报告 1 / 0，标记对账异常',
  ]);
  assert.deepEqual(exercise.scenarios, observation.map(([id]) => id));
  assert.deepEqual(scenarios.map(s => s.id), exercise.scenarios);
  const article = page.locator('article');
  assert.deepEqual(await article.locator('h1,h2').allTextContents(), [metadata.title, ...metadata.sections.map(s => s.heading)]);
  const body = await article.textContent();
  for (const phrase of ['标出入口等待、取消与两笔事务', '用首轮证据反驳', '原业务键重试，哪些副作用',
    '路由总预算是 600 毫秒', '整次调用 1.5 秒', '250 毫秒建连限制', '本地 2 秒定时器', 'sku-01、数量 1',
    'L1 合成题', 'L2 未取得。本轮 L3 未执行', '上游测试只读断言，未运行']) assert.ok(body.includes(phrase), phrase);
  const figures = await article.locator('figure').evaluateAll(items => items.map(el => [
    el.querySelector('img').alt, el.querySelector('figcaption').textContent, el.nextElementSibling.textContent,
  ]));
  assert.deepEqual(figures, [...original.matchAll(/!\[(.*?)\]\(\w+.svg "(.*?)"\)/g)]
    .map(([, alt, title], i) => [alt, title, '图示来源（见来源索引）' + ['SYS、ENV、CFG', 'CFG、ER、API、DDL、RUN'][i] + '。']));
  const imageHashes = [];
  for (const [i, image] of (await article.locator('figure img').all()).entries()) {
    const src = await image.getAttribute('src');
    const bytes = src.startsWith('data:') ? Buffer.from(src.split(',')[1], 'base64') : readFileSync(new URL(src, page.url()));
    assert.ok(bytes.equals(read(source, folder + ['order.svg', 'timeline.svg'][i])));
    imageHashes.push(digest(bytes));
  }
  for (const panel of await article.locator('.ltk-section, .ltk-preview').all()) {
    await panel.locator('summary').click();
  }
  const answer = await article.locator('.ltk-section').first().innerText();
  for (const phrase of ['首次 0 / 0', '首次 1 / 1', '丙选证据不足', '丁选对账不一致', '不作最终查询、不自动发第二次请求',
    '人工应暂停判单', '（101）', '甲重试创建 202', '乙提交并查回 303', '丁报告 404']) assert.ok(answer.includes(phrase), phrase);
  assert.deepEqual(await article.locator('.ltk-preview pre code').allTextContents(),
    metadata.resources.filter(item => item.kind === 'evidence').map(item => read(source, item.path).toString()));

  // The old HTML supplies only a test oracle. No old markup or data is copied to the migrated page.
  const html = read(audit, 'docs/acceptance/01A/v030/MBI-01A-LDS-0.3.0.html').toString();
  const baseline = JSON.parse(html.match(/<script [^>]*data-mbi-workbench-config[^>]*>(.*?)<\/script>/s)[1]);
  const actual = { objectives: metadata.objectives, figures, imageHashes, exercise, staticAnswers: true, replay: [] };
  if (!enabled) {
    assert.equal(await article.locator('[data-workbench]').isVisible(), false);
    return actual;
  }
  const panel = article.locator('[data-mbi-interaction]');
  await panel.waitFor();
  const config = JSON.parse(await article.locator('[data-mbi-workbench-config]').textContent());
  assert.deepEqual(config.scenarios, baseline.scenarios);
  assert.equal(await panel.locator('#question').textContent(), prediction.question);
  const select = panel.locator('[data-mbi-scenario]');
  const predict = panel.locator('[data-mbi-prediction]');
  assert.deepEqual(await predict.locator('option').allTextContents(), ['暂不预测', ...prediction.options]);
  for (const [i, scene] of scenarios.entries()) {
    const [id, count, first, counts, outcome] = observation[i];
    assert.equal(scene.steps.length, count);
    const values = scene.steps[first].metrics.map(m => m.value);
    assert.deepEqual(values, counts);
    assert.ok(scene.steps.at(-1).explanation.includes(outcome));
    await select.selectOption(id);
    assert.equal(await predict.inputValue(), '');
    const choice = prediction.options[[0, 1, 0, 3, 2][i]];
    await predict.selectOption(choice);
    for (const [step, snapshot] of scene.steps.entries()) {
      if (step) await panel.locator('[data-workbench-next]').click();
      assert.equal(await panel.locator('[data-workbench-explanation]').textContent(), snapshot.explanation);
      assert.equal(await panel.locator('[data-workbench-step]').textContent(), '第 ' + step + ' / ' + (count - 1) + ' 步');
      if (step) assert.equal(await panel.getAttribute('data-state'), snapshot.status);
      const canvas = panel.locator('[data-mbi-diagnostic]');
      if (snapshot.diagnostic) assert.equal(await canvas.locator('p').textContent(), snapshot.diagnostic);
      assert.deepEqual(await canvas.locator('dd').allTextContents(), (snapshot.metrics ?? []).map(m => (m.value ?? '未记录') + ' ' + m.unit));
    }
    assert.equal(await predict.inputValue(), choice);
    assert.ok((await panel.locator('[data-mbi-result]').innerText()).includes(choice));
    await panel.locator('[data-workbench-reset]').click();
    assert.equal(await select.inputValue(), id);
    assert.equal(await predict.inputValue(), '');
    assert.equal(await panel.locator('[data-workbench-explanation]').textContent(), scene.steps[0].explanation);
    await predict.selectOption(prediction.options[0]);
    actual.replay.push({ id, count, firstCounts: values, choice, outcome, reset: true });
  }
  return actual;
}
