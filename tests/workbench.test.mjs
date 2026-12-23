import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { preview } from '../dist/preview.js';

function lesson(t) {
  const root = mkdtempSync(join(tmpdir(), 'workbench-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const resourceRoot = join(root, 'course');
  const file = join(resourceRoot, 'text', 'a.md');
  const render = join(resourceRoot, 'view', 'render.json');
  const script = join(resourceRoot, 'view', 'demo.js');
  const style = join(resourceRoot, 'view', 'demo.css');
  const data = join(resourceRoot, 'data.json');
  mkdirSync(join(resourceRoot, 'text'), { recursive: true });
  mkdirSync(join(resourceRoot, 'view'));
  writeFileSync(file, '# 回放\n## 实验\n[下载](../data.json)\n## 答案\n两次。');
  writeFileSync(data, '{"value":"</ScRiPt><script>injected()</script>"}');
  writeFileSync(script, 'throw new Error("MUST_ONLY_RUN_IN_BROWSER");\nfunction mount() {} // </script>');
  writeFileSync(style, '.value {color: red}');
  writeFileSync(render, JSON.stringify({ workbench: [
    { resource: '../data.json', script: 'demo.js', style: 'demo.css' },
    { section: ['答案'], script: './demo.js' },
  ] }, null, 2));
  const run = options => preview({ file, render, resourceRoot, command: 'check', ...options });
  return { run, root, render, script, style, data };
}

test('resource and section slots share one inert script source, including literal closing tags', async t => {
  const { run, render, script, style, data } = lesson(t);
  const check = await run();
  assert.equal(check.exit, 0);
  const build = await run({ command: 'build' });
  assert.equal(build.exit, 0);
  assert.equal(build.bytes, check.bytes);
  const html = readFileSync(build.output, 'utf8');
  assert.equal(html.split('MUST_ONLY_RUN_IN_BROWSER').length, 2);
  assert.doesNotMatch(html, /<script>injected|\/\/ <\/script>/i);
  assert.equal(html.match(/data-workbench="\d"/g).length, 2);
  assert.match(html, /download="data.json"/);
  for (const output of [render, script, style, data]) {
    const before = readFileSync(output);
    assert.equal((await run({ command: 'build', output })).exit, 2);
    assert.deepEqual(readFileSync(output), before);
  }
});

test('missing script, external style and broken JSON report config locations before any write', async t => {
  const { run, root, render, script, style, data } = lesson(t);
  rmSync(script);
  writeFileSync(style, '@import "https://example.org/style.css";');
  writeFileSync(data, '{');
  const output = join(root, 'old.html');
  writeFileSync(output, 'old');
  const check = await run();
  assert.equal(check.exit, 1);
  assert.deepEqual(check.diagnostics.map(d => d.target).sort(),
    ['workbench[0].resource', 'workbench[0].script', 'workbench[0].style', 'workbench[1].script']);
  assert.ok(check.diagnostics.every(d => d.file === render && d.line && d.column));
  assert.match(check.diagnostics.find(d => d.code === 'WORKBENCH_RESOURCE').message, /data\.json/);
  assert.deepEqual((await run({ command: 'build', output })).diagnostics, check.diagnostics);
  assert.equal(readFileSync(output, 'utf8'), 'old');
});

test('a course-side script symlink cannot widen the shared resource root', async t => {
  const { run, root, script } = lesson(t);
  rmSync(script);
  const external = join(root, 'external.js');
  writeFileSync(external, 'function mount() {}');
  symlinkSync(external, script);
  const result = await run();
  assert.equal(result.exit, 1);
  assert.equal(result.diagnostics.length, 2);
  assert.ok(result.diagnostics.every(d => d.code === 'WORKBENCH_SCRIPT' && d.message.includes('根目录')));
});

test('a symlink followed by .. cannot make the config reader and output guard disagree', async t => {
  const { run, root, render } = lesson(t);
  symlinkSync('course/view', join(root, 'alias'), 'dir');
  const config = join(root, 'course', 'config.json');
  writeFileSync(config, '{}');
  writeFileSync(join(root, 'config.json'), '{}');
  const result = await run({ command: 'build', output: config, render: root + '/alias/../config.json' });
  assert.equal(result.exit, 1);
  assert.equal(result.diagnostics[0].code, 'INVALID_CONFIG');
  assert.equal(readFileSync(config, 'utf8'), '{}');
  assert.equal((await run({ render: render.replace('/view/', '/text/../view/') })).exit, 0);
});
