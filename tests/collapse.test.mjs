import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { preview } from '../dist/preview.js';

const cli = fileURLToPath(new URL('../dist/cli.js', import.meta.url));
const source = [
  '# 阅读 [^n]', '[原段](#练习) [原子节](#答案) [原后代](#复算)',
  '## 练习', '### 答案', '#### 复算', '推导',
  '## 对照', '### 答案', '答复',
  '## 独立章节', '更多说明', '[^n]: 补充来源',
].join('\n\n');
const base = { section: ['练习'] };

function sample(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'toolkit-collapse-'));
  const file = join(cwd, 'note.md');
  const render = join(cwd, 'render.json');
  t.after(() => rmSync(cwd, { force: true, recursive: true }));
  writeFileSync(file, source);
  return {
    render,
    configure(collapse) {
      writeFileSync(render, typeof collapse === 'string' ? collapse : JSON.stringify({ collapse }, null, 2));
    },
    run(command, mode, out, plain = false) {
      const args = [cli, command, 'note.md', '--mode', mode, '--json'];
      if (!plain) args.push('--render', 'render.json');
      if (command === 'build') args.push('-o', out);
      const result = spawnSync(process.execPath, args, { cwd, encoding: 'utf8', timeout: 30000 });
      assert.ifError(result.error);
      assert.equal(result.stderr, '');
      return { status: result.status, ...JSON.parse(result.stdout) };
    },
    inspect: (command, mode, output) => preview({ command, file, render, mode, output: join(cwd, output) }),
    read: file => readFileSync(join(cwd, file), 'utf8'),
    exists: file => existsSync(join(cwd, file)),
  };
}

function links(html, navigation) {
  const nav = new RegExp('<nav ' + navigation + '[^>]*>(.*?)</nav>', 's').exec(html);
  return [...(nav?.[1] ?? '').matchAll(/href="#([^"]+)"/g)].map(match => decodeURIComponent(match[1]));
}

test('compiled CLI supports each independent collapse option and preserves heading identity', t => {
  const { configure, run, read } = sample(t);
  for (const mode of ['single', 'directory']) {
    const out = mode === 'single' ? 'page.html' : 'page';
    for (const options of [{}, { inToc: false }, { shortcutLabel: '读 <标记>' },
      { inToc: false, shortcutLabel: '读 <标记>' }]) {
      configure([{ ...base, ...options }, { section: ['练习', '答案'] }]);
      assert.equal(run('check', mode).status, 0);
      assert.equal(run('build', mode, out).status, 0);
      const html = read(mode === 'single' ? out : out + '/index.html');
      assert.deepEqual(links(html, 'aria-label="目录"'),
        [...(options.inToc === false ? [] : ['练习', '答案']), '对照', '答案-1', '独立章节']);
      assert.deepEqual(links(html, 'class="ltk-section-shortcuts"'),
        options.shortcutLabel ? ['toolkit:section:练习'] : []);
      assert.match(html, /<h2 id="练习"(?: tabindex="-1")?>练习<\/h2>/);
      assert.match(html, /<h3 id="答案"(?: tabindex="-1")?>答案<\/h3>/);
      assert.match(html, /<h4 id="复算">复算<\/h4>/);
      assert.match(html, /<h3 id="答案-1">答案<\/h3>/);
      assert.match(html, /href="#%E7%BB%83%E4%B9%A0">原段<\/a>/);
      if (options.shortcutLabel) {
        assert.match(html, /<summary id="toolkit:section:练习">练习<\/summary>/);
        assert.match(html, /读 &#x3C;标记>/);
        assert.doesNotMatch(html, /读 <标记>/);
      } else assert.doesNotMatch(html, /<nav class="ltk-section-shortcuts"/);
    }
  }
});

test('all excluded headings omit the main TOC and ordered summary IDs coexist with footnotes', t => {
  const { configure, run, read } = sample(t);
  const collapse = [
    { section: ['独立章节'], inToc: false, shortcutLabel: '最后读' },
    { section: ['对照'], inToc: false, shortcutLabel: '再读' },
    { ...base, inToc: false, shortcutLabel: '先读' },
  ];
  configure(collapse);
  assert.equal(run('build', 'single', 'page.html').status, 0);
  const html = read('page.html');
  assert.doesNotMatch(html, /<details class="lds-toc"/);
  assert.deepEqual(links(html, 'class="ltk-section-shortcuts"'),
    ['toolkit:section:练习', 'toolkit:section:对照', 'toolkit:section:独立章节']);
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes('toolkit:content'));
  assert.ok(ids.some(id => id.startsWith('toolkit:fn-')));

  configure([{ section: ['练习', '答案', '复算'], inToc: true, shortcutLabel: '查推导' },
    { section: ['对照', '答案'], inToc: false, shortcutLabel: '读对照答案' }]);
  assert.equal(run('build', 'single', 'page.html').status, 0);
  const mixed = read('page.html');
  assert.deepEqual(links(mixed, 'aria-label="目录"'), ['练习', '答案', '对照', '独立章节']);
  assert.deepEqual(links(mixed, 'class="ltk-section-shortcuts"'), ['toolkit:section:复算', 'toolkit:section:答案-1']);
});

test('preserves joiners and variation selectors in distinct shortcut labels', async t => {
  const { configure, inspect, read } = sample(t);
  for (const labels of [['می‌روم', 'میروم'], ['👩‍💻', '👩💻'], ['看 ♥︎', '看 ♥️']]) {
    configure([{ ...base, shortcutLabel: labels[0] }, { section: ['对照'], shortcutLabel: labels[1] }]);
    assert.equal((await inspect('build', 'single', 'page.html')).exit, 0);
    const html = read('page.html');
    for (const label of labels) assert.ok(html.includes('>' + label + '</a>'));
  }
});

test('rejects invalid and conflicting options at config locations without replacing artifacts', async t => {
  const { configure, run, read, exists, inspect, render } = sample(t);
  const reject = [
    [[{ ...base, inToc: 'false' }], 'INVALID_CONFIG'],
    [[{ ...base, inToc: null }], 'INVALID_CONFIG'],
    [[{ ...base, shortcutLabel: false }], 'INVALID_CONFIG'],
    [[{ ...base, shortcutLabel: '\t \u3000' }], 'INVALID_CONFIG'],
    [[{ ...base, shortcutLabel: '\u200b\ufe0f\u2800' }], 'INVALID_CONFIG'],
    [[{ ...base, shortcutlabel: '入口' }], 'INVALID_CONFIG'],
    ['{\n"collapse":[{"section":["练习"],"inToc":false,"inToc":true}]\n}', 'INVALID_CONFIG'],
    ['{\n"collapse":[{"section":["练习"],"shortcutLabel":"一","shortcutLabel":"二"}]\n}', 'INVALID_CONFIG'],
    [[{ section: ['缺失'], shortcutLabel: '读' }], 'MISSING_TARGET'],
    [[{ section: ['答案'], inToc: false }], 'AMBIGUOUS_TARGET'],
    [[base, { ...base, shortcutLabel: '读' }], 'BINDING_CONFLICT'],
    [[{ section: ['练习', '答案', '复算'], inToc: true }, { ...base, inToc: false }], 'BINDING_CONFLICT'],
    [[{ section: ['练习', '答案'], shortcutLabel: '读' }, base], 'BINDING_CONFLICT'],
    [[{ ...base, shortcutLabel: '打开  答案' }, { section: ['对照'], shortcutLabel: '打开\t答案' }], 'BINDING_CONFLICT'],
    ...['\u00ad', '\u2060', '\ufeff', '\u200b', '\u061c', '\u200f', '\u202a\u202c', '\u2066\u2069', '\u200e'].map(hint => [
      [{ ...base, shortcutLabel: '查看章节' }, { section: ['对照'], shortcutLabel: '查' + hint + '看章节' }],
      'BINDING_CONFLICT',
    ]),
  ];
  for (const mode of ['single', 'directory']) {
    const out = mode === 'single' ? 'page.html' : 'page';
    const entry = mode === 'single' ? out : out + '/index.html';
    assert.equal(run('build', mode, out, true).status, 0);
    const original = read(entry);
    const manifest = mode === 'directory' ? read(out + '/.learning-toolkit.json') : undefined;
    for (const [config, expected] of reject) {
      configure(config);
      const checked = await inspect('check', mode, out);
      const built = await inspect('build', mode, out);
      assert.equal(checked.exit, 1, JSON.stringify(config));
      assert.equal(built.exit, 1);
      assert.deepEqual(built.diagnostics, checked.diagnostics);
      const [error] = built.diagnostics;
      assert.equal(error.code, expected);
      assert.equal(error.file, render);
      assert.ok(error.line >= 2 && error.column > 0);
      assert.match(error.target, /^collapse\[\d+\]$/);
      assert.equal(read(entry), original);
      if (manifest !== undefined) assert.equal(read(out + '/.learning-toolkit.json'), manifest);
    }
    const missing = mode === 'single' ? 'missing.html' : 'missing';
    const rejected = run('check', mode);
    const refused = run('build', mode, missing);
    const protectedOutput = run('build', mode, out);
    assert.equal(rejected.status, 1);
    assert.equal(refused.status, 1);
    assert.equal(protectedOutput.status, 1);
    assert.deepEqual(rejected.diagnostics, refused.diagnostics);
    assert.deepEqual(rejected.diagnostics, protectedOutput.diagnostics);
    const [error] = refused.diagnostics;
    assert.equal(error.file, 'render.json');
    assert.equal(error.code, 'BINDING_CONFLICT');
    assert.equal(error.target, 'collapse[1]');
    assert.ok(error.line > 2 && error.column > 0);
    assert.equal(exists(missing), false);
    assert.equal(read(entry), original);
    if (manifest !== undefined) assert.equal(read(out + '/.learning-toolkit.json'), manifest);
  }
});
