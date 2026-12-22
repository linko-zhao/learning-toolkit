import assert from 'node:assert/strict';
import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { decodeLocalReference, resolveResource } from '../dist/paths.js';

async function fixture(t) {
  const dir = await mkdtemp(path.join(tmpdir(), 'toolkit-paths-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const root = await realpath(dir);
  const lesson = path.join(root, 'lesson');
  await mkdir(lesson);
  return { root, lesson, source: path.join(lesson, '任意.md') };
}

test('split the fragment before decoding each component exactly once', () => {
  assert.deepEqual(decodeLocalReference('读%20数+%23%2520.md#%E7%AB%A0%2520'), {
    pathname: '读 数+#%20.md',
    fragment: '章%20',
  });
  assert.deepEqual(decodeLocalReference('#答案'), { pathname: '', fragment: '答案' });
  for (const target of ['a%ZZ', 'a%FF', 'a#bad%', '#%FF']) {
    assert.throws(() => decodeLocalReference(target), URIError);
  }
});

test('a wider root changes permission, not the lookup directory', async (t) => {
  const { root, lesson, source } = await fixture(t);
  const shared = path.join(root, 'data.json');
  const local = path.join(lesson, 'data.json');
  await writeFile(shared, '[]');
  await writeFile(local, '[1]');
  await assert.rejects(resolveResource('../data.json', source), RangeError);
  assert.equal(await resolveResource('../data.json', source, root), shared);
  assert.equal(await resolveResource('data.json', source, root), local);
  assert.equal(await resolveResource('data.json', path.join(root, 'view.json'), root), shared);
});

test('config filenames are literal and missing files retain ENOENT', async (t) => {
  const { source, lesson } = await fixture(t);
  const file = path.join(lesson, '读 数.js');
  await writeFile(file, '');
  assert.equal(await resolveResource('读 数.js', source), file);
  const target = decodeLocalReference('读%2520数.js');
  await assert.rejects(resolveResource(target.pathname, source), { code: 'ENOENT' });
  await assert.rejects(resolveResource('.', source), TypeError);
});

test('reject remote, absolute, invalid and encoded escaping references', async (t) => {
  const { source } = await fixture(t);
  for (const target of ['', '/x', '//host/x', 'C:/x', '%5C%5Chost%5Cx', 'a%00b', 'https://example.org/x', 'file:x']) {
    await assert.rejects(resolveResource(decodeLocalReference(target).pathname, source), TypeError);
  }
  await assert.rejects(resolveResource(decodeLocalReference('%2e%2e%2fx').pathname, source), RangeError);
});

test('resolve aliases inside the root but reject links to a sibling with the same prefix', async (t) => {
  const { root, lesson, source } = await fixture(t);
  const sibling = path.join(root, 'lesson-other');
  await mkdir(sibling);
  const file = path.join(sibling, 'data.json');
  await writeFile(file, '[]');
  await symlink(sibling, path.join(lesson, 'alias'), 'junction');
  await assert.rejects(resolveResource('alias/data.json', source), RangeError);
  assert.equal(await resolveResource('alias/data.json', source, root), file);
});
