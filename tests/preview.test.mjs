import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, linkSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const entry = fileURLToPath(new URL('../dist/cli.js', import.meta.url));

function setup(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'learning test-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  cpSync(new URL('fixtures/gate-a/', import.meta.url), join(cwd, '课'), { recursive: true });
  function run(status, ...args) {
    const result = spawnSync(process.execPath, [entry, ...args, '--json'], { cwd, encoding: 'utf8' });
    assert.equal(result.status, status, result.stderr + result.stdout);
    assert.equal(result.stderr, '');
    const report = JSON.parse(result.stdout);
    assert.equal(report.success, status === 0);
    return report;
  }
  return { cwd, run, read: file => readFileSync(join(cwd, file), 'utf8') };
}

test('check leaves no files, build resolves both destinations from outside the package', t => {
  const { cwd, run, read } = setup(t);
  const input = '课/lesson.md';
  const check = run(0, 'check', input);
  assert.deepEqual(check.diagnostics, []);
  assert.deepEqual(readdirSync(join(cwd, '课')), ['lesson.md', 'status.svg']);
  assert.equal(run(0, 'build', input).output, join(cwd, '课/lesson.html'));
  const html = read('课/lesson.html');
  assert.equal(check.bytes, Buffer.byteLength(html));
  assert.match(html, /<title>探索重试<\/title>/);
  assert.ok(html.includes('src="data:image/svg+xml;base64,' + Buffer.from(read('课/status.svg')).toString('base64') + '"'));
  assert.equal(run(0, 'build', input, '--output', '另存.html').output, join(cwd, '另存.html'));
  assert.equal(read('另存.html'), html);
});

test('content errors agree, are ordered and leave the previous result intact', t => {
  const { cwd, run, read } = setup(t);
  writeFileSync(join(cwd, 'doc.md'), '<div>\n\n![图](missing.png)\n\n[坏](%ZZ)');
  writeFileSync(join(cwd, 'doc.html'), 'previous');
  const report = run(1, 'check', 'doc.md');
  assert.deepEqual(report.diagnostics.map(d => [d.line, d.column, d.code]),
    [[1, 1, 'RAW_HTML'], [3, 1, 'MISSING_RESOURCE'], [5, 1, 'INVALID_ENCODING']]);
  assert.deepEqual(run(1, 'build', 'doc.md'), report);
  assert.equal(read('doc.html'), 'previous');
});

test('output cannot replace source or resources through aliases', t => {
  const { cwd, run, read } = setup(t);
  const input = '课/lesson.md';
  const image = '课/status.svg';
  const original = [read(input), read(image)];
  linkSync(join(cwd, image), join(cwd, 'hard'));
  symlinkSync(input, join(cwd, 'soft'));
  symlinkSync('课', join(cwd, 'alias'), 'dir');
  for (const path of [input, image, 'soft', 'hard', '课', 'alias/status.svg',
    'alias/lesson.md', '课/lesson.md/out.html', 'absent/out.html']) {
    assert.equal(run(2, 'build', input, '-o', path).diagnostics[0].target, 'output');
  }
  assert.deepEqual([read(input), read(image)], original);
});

test('invalid combinations and missing inputs produce a single machine-readable error', t => {
  const { run } = setup(t);
  for (const args of [['check', 'a', '-o', 'x'], ['build', 'a', '--json'],
    ['build', 'a', '-o', 'x', '--output', 'y'], ['check'], ['build', 'a', '--mode', 'directory'],
    ['check', 'a', '--mode', 'file'], ['build', 'a', '--render'], ['check', 'a', '--render', 'x', '--render', 'y'],
    ['build', 'a', '--mode', 'single', '--mode', 'directory', '-o', 'b']]) {
    assert.equal(run(2, ...args).diagnostics[0].code, 'USAGE');
  }
  assert.equal(run(2, 'check', 'missing.md').diagnostics[0].target, 'input');
});

test('attachment bytes survive output through a symlinked parent', t => {
  const { cwd, run, read } = setup(t);
  mkdirSync(join(cwd, 'real/deep'), { recursive: true });
  symlinkSync('real/deep', join(cwd, 'alias'), 'dir');
  writeFileSync(join(cwd, '课/lesson.md'), '[文件](status.svg)');
  run(0, 'build', '课/lesson.md', '-o', 'alias/out.html');
  const html = read('alias/out.html');
  assert.ok(html.includes('href="data:application/octet-stream;base64,' +
    Buffer.from(read('课/status.svg')).toString('base64') + '"'));
  assert.ok(html.includes('download="status.svg"'));
});

test('data URLs preserve PNG bytes and individual SVG fragments across repeated builds', t => {
  const { cwd, run, read } = setup(t);
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNgYGAAAAAEAAH2FzhVAAAAAElFTkSuQmCC';
  writeFileSync(join(cwd, '图#.png'), Buffer.from(png, 'base64'));
  writeFileSync(join(cwd, 'a.md'), '![甲](图%23.png) ![乙](课/status.svg#abc) ![丙](课/status.svg#def)');
  writeFileSync(join(cwd, 'a.html'), 'old');
  run(0, 'build', 'a.md');
  const html = read('a.html');
  assert.ok(html.includes('src="data:image/png;base64,' + png + '"'));
  const svg = Buffer.from(read('课/status.svg')).toString('base64');
  for (const id of ['abc', 'def']) assert.ok(html.includes('src="data:image/svg+xml;base64,' + svg + '#' + id + '"'));
  run(0, 'build', 'a.md');
  assert.equal(read('a.html'), html);
  assert.deepEqual(readdirSync(cwd), ['a.html', 'a.md', '图#.png', '课']);
});

test('renamed active SVG fails both commands before the previous preview is touched', t => {
  const { cwd, run, read } = setup(t);
  writeFileSync(join(cwd, 'bad.png'), '<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>');
  writeFileSync(join(cwd, 'a.md'), '# 标题\n\n![错误图片](bad.png)');
  writeFileSync(join(cwd, 'a.html'), 'previous');
  const report = run(1, 'check', 'a.md');
  assert.deepEqual(report.diagnostics.map(d => [d.line, d.column, d.code]), [[3, 1, 'INVALID_IMAGE']]);
  assert.deepEqual(run(1, 'build', 'a.md'), report);
  assert.equal(read('a.html'), 'previous');
});

for (const operation of ['writeFile', 'rename']) {
  test(operation + ' failure preserves the old file and removes staging debris', t => {
    const { cwd, read } = setup(t);
    writeFileSync(join(cwd, 'old.html'), 'previous');
    // Inject a failure only in this CLI process, after staging at least partial contents.
    writeFileSync(join(cwd, 'fail.mjs'), `
      import fs from 'node:fs/promises';
      import { syncBuiltinESMExports } from 'node:module';
      const write = fs.writeFile;
      fs.${operation} = async path => {
        if ('${operation}' === 'writeFile') await write(path, 'partial');
        throw new Error('injected ${operation}');
      };
      syncBuiltinESMExports();
    `);
    const before = readdirSync(cwd);
    const result = spawnSync(process.execPath, ['--import', './fail.mjs', entry, 'build',
      '课/lesson.md', '-o', 'old.html', '--json'], { cwd, encoding: 'utf8' });
    assert.equal(result.status, 2, result.stderr);
    const [diagnostic] = JSON.parse(result.stdout).diagnostics;
    assert.equal(diagnostic.target, 'output');
    assert.equal(diagnostic.message, 'injected ' + operation);
    assert.equal(read('old.html'), 'previous');
    assert.deepEqual(readdirSync(cwd), before);
  });
}

test('a wider root allows shared files without changing the base directory or download names', t => {
  const { cwd, run, read } = setup(t);
  writeFileSync(join(cwd, '课/a.md'), [
    '[本地](读%20数.md#小节)', '[共享](../读%20数.md)', '[外链](https://example.org/#fragment)',
  ].join('\n'));
  writeFileSync(join(cwd, '课/读 数.md'), '[缺文件](ignored)');
  writeFileSync(join(cwd, '读 数.md'), Buffer.from([0, 255, 13, 10]));
  const input = '课/a.md';
  const closed = run(1, 'check', input);
  assert.deepEqual(closed.diagnostics.map(d => [d.line, d.column, d.code]),
    [[1, 1, 'ATTACHMENT_FRAGMENT'], [2, 1, 'RESOURCE_OUTSIDE_ROOT']]);
  const report = run(0, 'build', input, '--resource-root', '.');
  assert.deepEqual(report.diagnostics, [closed.diagnostics[0]]);
  assert.deepEqual(run(0, 'check', input, '--resource-root', '.').diagnostics, report.diagnostics);
  const html = read('课/a.html');
  assert.match(html, /href="https:\/\/example.org\/#fragment"/);
  assert.equal(html.split('download="读 数.md"').length, 3);
  const attachments = [...html.matchAll(/href="data:application\/octet-stream;base64,([^"]+)"/g)];
  assert.deepEqual(attachments.map(m => Buffer.from(m[1], 'base64')), [
    Buffer.from('[缺文件](ignored)'), Buffer.from([0, 255, 13, 10]),
  ]);
  assert.equal(run(2, 'check', input, '--resource-root', 'missing').diagnostics[0].target, 'resource-root');
  assert.equal(run(2, 'check', input, '--resource-root', '.', '--resource-root', '.').diagnostics[0].code, 'USAGE');
});

test('encoded escapes and symbolic links cannot bypass the resource boundary', t => {
  const { cwd, run } = setup(t);
  writeFileSync(join(cwd, 'shared'), 'data');
  symlinkSync('../shared', join(cwd, '课/alias'));
  writeFileSync(join(cwd, '课/a.md'), '[a](alias)\n[b](%2e%2e%2fshared)\n[c](missing)\n[d](坏%FF)');
  const report = run(1, 'check', '课/a.md');
  assert.deepEqual(report.diagnostics.map(d => [d.line, d.code]), [
    [1, 'RESOURCE_OUTSIDE_ROOT'], [2, 'RESOURCE_OUTSIDE_ROOT'], [3, 'MISSING_RESOURCE'], [4, 'INVALID_ENCODING'],
  ]);
  assert.deepEqual(run(1, 'build', '课/a.md'), report);
});

test('large downloads produce a size warning without rejecting the preview', t => {
  const { cwd, run } = setup(t);
  writeFileSync(join(cwd, 'a.md'), '[下载](data.bin)');
  writeFileSync(join(cwd, 'data.bin'), Buffer.alloc(8 * 1024 * 1024));
  const report = run(0, 'build', 'a.md');
  assert.ok(report.bytes > 10 * 1024 * 1024);
  assert.deepEqual(report.diagnostics.map(d => [d.severity, d.code]), [['warning', 'LARGE_HTML']]);
  assert.equal(report.bytes, readFileSync(join(cwd, 'a.html')).length);
  assert.deepEqual(run(0, 'check', 'a.md').diagnostics, report.diagnostics);
});
