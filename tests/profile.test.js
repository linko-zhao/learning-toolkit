import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cp, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadProjectProfile, readProjectProgress } from '../src/profile.js';

async function copyProfile(t, name = 'mbi') {
  const parent = await mkdtemp(path.join(tmpdir(), 'learning-profile-'));
  const root = path.join(parent, name);
  await cp(`fixtures/projects/${name}`, root, { recursive: true });
  t.after(() => rm(parent, { recursive: true, force: true }));
  return root;
}


test('loads a Markdown-only MBI profile without requiring a builder', async () => {
  const profile = await loadProjectProfile('fixtures/projects/mbi');
  assert.equal(profile.project, 'modern-backend-infrastructure');
  assert.equal(profile.generation.mode, 'markdown-only');
  assert.equal(profile.generation.builder, undefined);
  assert.deepEqual(profile.validation.command, ['node', 'scripts/validate.mjs']);
  assert.equal(profile.publishing.enabled, false);
});

test('blocks a profile when an authoritative specification is missing', async (t) => {
  const root = await copyProfile(t);
  await rm(path.join(root, 'lesson-spec.md'));
  await assert.rejects(loadProjectProfile(root), (error) => {
    assert.equal(error.name, 'ProfileError');
    assert.deepEqual(error.diagnostics, [{
      code: 'DOCUMENT_MISSING',
      path: 'lesson-spec.md',
      message: 'Referenced project document is missing: lesson_spec'
    }]);
    return true;
  });
});

test('rejects an executable or unknown progress adapter', async (t) => {
  const root = await copyProfile(t);
  const config = path.join(root, 'learning.yaml');
  const text = await readFile(config, 'utf8');
  await writeFile(config, text.replace('adapter: mbi-published-lessons', 'adapter: ./adapter.mjs'));
  await assert.rejects(loadProjectProfile(root), (error) => {
    assert.equal(error.diagnostics[0].code, 'PROGRESS_ADAPTER_UNKNOWN');
    assert.equal(error.diagnostics[0].path, 'progress.adapter');
    return true;
  });
});

test('reads only the MBI published-lessons authority', async () => {
  const profile = await loadProjectProfile('fixtures/projects/mbi');
  const progress = await readProjectProgress(profile);
  assert.equal(progress.adapter, 'mbi-published-lessons');
  assert.deepEqual(progress.published.map(({ id }) => id), ['01A', '01B', '01C', '02A']);
  assert.deepEqual(progress.diagnostics, []);
});

test('cross-checks MAR STATUS and the release manifest without publishing candidates', async () => {
  const profile = await loadProjectProfile('fixtures/projects/mar');
  const progress = await readProjectProgress(profile);
  assert.equal(progress.adapter, 'mar-status-manifest');
  assert.deepEqual(progress.published.map(({ id }) => id), ['L01']);
  assert.deepEqual(progress.diagnostics, []);
});

test('diagnoses unfinished prerequisites and content that disagrees with publication', async () => {
  const profile = await loadProjectProfile('fixtures/projects/mar');
  const progress = await readProjectProgress(profile, [
    { id: 'L01', project: 'mini-agent-runtime', type: '原理型', prerequisites: [], status: 'draft', extensions: {} },
    { id: 'L02', project: 'mini-agent-runtime', type: '运行机制型', prerequisites: [], status: 'content-ready', extensions: {} },
    { id: 'L03', project: 'mini-agent-runtime', type: '工程实践型', prerequisites: ['L02'], status: 'planned', extensions: {} }
  ]);
  assert.deepEqual(progress.diagnostics.map(({ code, path }) => ({ code, path })), [
    { code: 'PUBLISHED_CONTENT_NOT_READY', path: 'lessons/L01/status' },
    { code: 'PREREQUISITE_INCOMPLETE', path: 'lessons/L03/prerequisites/L02' }
  ]);
});

test('detects prerequisite cycles independently of publication state', async () => {
  const profile = await loadProjectProfile('fixtures/projects/mbi');
  const base = { project: 'modern-backend-infrastructure', type: 'A', status: 'content-ready', extensions: {} };
  const progress = await readProjectProgress(profile, [
    { ...base, id: '01A', prerequisites: ['02A'] },
    { ...base, id: '02A', prerequisites: ['01A'] }
  ]);
  assert.deepEqual(progress.diagnostics.map(({ code }) => code), ['PREREQUISITE_CYCLE']);
  assert.match(progress.diagnostics[0].message, /01A.*02A.*01A/);
});

test('rejects unknown lesson types, undeclared extensions and cross-project content', async () => {
  const profile = await loadProjectProfile('fixtures/projects/mar');
  const base = { project: 'mini-agent-runtime', prerequisites: [], status: 'draft', extensions: {} };
  const progress = await readProjectProgress(profile, [
    { ...base, id: 'L02', type: 'A' },
    { ...base, id: 'L03', type: '综合型', extensions: { mystery: {} } },
    { ...base, id: 'L04', project: 'modern-backend-infrastructure', type: '综合型' }
  ]);
  assert.deepEqual(progress.diagnostics.map(({ code, path }) => ({ code, path })), [
    { code: 'LESSON_TYPE_UNKNOWN', path: 'lessons/L02/type' },
    { code: 'LESSON_EXTENSION_UNKNOWN', path: 'lessons/L03/extensions/mystery' },
    { code: 'LESSON_PROJECT_MISMATCH', path: 'lessons/L04/project' }
  ]);
});

test('rejects unsupported Profile versions and non-JSON YAML features', async (t) => {
  const root = await copyProfile(t);
  const config = path.join(root, 'learning.yaml');
  const original = await readFile(config, 'utf8');
  await writeFile(config, original.replace('profile_version: 1', 'profile_version: 2'));
  await assert.rejects(loadProjectProfile(root), (error) => error.diagnostics[0].code === 'PROFILE_VERSION_UNSUPPORTED');
  await writeFile(config, `${original}project: duplicate\n`);
  await assert.rejects(loadProjectProfile(root), (error) => error.diagnostics[0].code === 'PROFILE_YAML_INVALID');
  await writeFile(config, `${original}\nshared: &shared value\ncopy: *shared\n`);
  await assert.rejects(loadProjectProfile(root), (error) => error.diagnostics[0].code === 'PROFILE_YAML_INVALID');
});

test('rejects lexical and symlink escapes from the project root', async (t) => {
  const root = await copyProfile(t);
  const config = path.join(root, 'learning.yaml');
  const original = await readFile(config, 'utf8');
  await writeFile(config, original.replace('agent: AGENT.md', 'agent: ../AGENT.md'));
  await assert.rejects(loadProjectProfile(root), (error) => error.diagnostics[0].code === 'PROFILE_PATH_OUTSIDE_ROOT');
  await writeFile(config, original.replace('agent: AGENT.md', 'agent: linked.md'));
  await symlink(path.join(root, '..', 'outside.md'), path.join(root, 'linked.md'));
  await writeFile(path.join(root, '..', 'outside.md'), '# Outside\n');
  await assert.rejects(loadProjectProfile(root), (error) => error.diagnostics[0].code === 'PROFILE_PATH_OUTSIDE_ROOT');
});

test('requires the MAR release record and reports STATUS/manifest disagreement', async (t) => {
  const root = await copyProfile(t, 'mar');
  const config = path.join(root, 'learning.yaml');
  const original = await readFile(config, 'utf8');
  await writeFile(config, original.replace('  release_record: docs/course-v2/manifest.json\n', ''));
  await assert.rejects(loadProjectProfile(root), (error) => error.diagnostics[0].code === 'PROFILE_CONFIG_CONFLICT');
  await writeFile(config, original);
  await writeFile(path.join(root, 'STATUS.md'), '# Project Status\n\nNo units are published.\n');
  const progress = await readProjectProgress(await loadProjectProfile(root));
  assert.deepEqual(progress.diagnostics.map(({ code }) => code), ['PROGRESS_AUTHORITY_CONFLICT']);
});

test('blocks duplicate MBI publication records without changing the index', async (t) => {
  const root = await copyProfile(t);
  const profile = await loadProjectProfile(root);
  const index = path.join(root, 'index.html');
  const script = (body) => `<script type=Application/JSON id=published-lessons>${body}</script>`;
  const valid = script('{"01A":{"path":"01a.html"}}');
  await writeFile(index, `<!-- ${script('{}')} -->${valid}`);
  assert.deepEqual((await readProjectProgress(profile)).published, [{ id: '01A', path: '01a.html' }]);
  for (const html of [valid + script('{}'), valid.replace('</script>', ''), script('{"01A":{"path":"01a.html"},"01A":{"path":"wrong.html"}}')]) {
    await writeFile(index, html);
    const { published, diagnostics } = await readProjectProgress(profile);
    assert.deepEqual(published, []);
    assert.deepEqual(diagnostics.map(({ code }) => code), ['PROGRESS_AUTHORITY_INVALID']);
    assert.equal(await readFile(index, 'utf8'), html);
  }
});

test('blocks matching MAR authorities that repeat the same published course', async (t) => {
  const root = await copyProfile(t, 'mar');
  const profile = await loadProjectProfile(root);
  const statusPath = path.join(root, profile.progress.authority);
  const manifestPath = path.join(root, profile.progress.release_record);
  const status = '**L01 v1 Published**\n**L01 v2 Published**\n';
  const manifest = JSON.stringify({ schemaVersion: 1, units: [
    { id: 'L01', version: '1', status: 'published' },
    { id: 'L01', version: '2', status: 'published' }
  ] });
  await writeFile(statusPath, status);
  await writeFile(manifestPath, manifest);
  const { published, diagnostics } = await readProjectProgress(profile);
  assert.deepEqual(published, []);
  assert.deepEqual(diagnostics.map(({ code }) => code), ['PROGRESS_AUTHORITY_CONFLICT']);
  assert.equal(await readFile(statusPath, 'utf8'), status);
  assert.equal(await readFile(manifestPath, 'utf8'), manifest);
});

test('blocks lesson types declared only in Profile but absent from the project specification', async (t) => {
  const root = await copyProfile(t);
  const config = path.join(root, 'learning.yaml');
  const text = await readFile(config, 'utf8');
  await writeFile(config, text.replace('lesson_types: [A, B, C]', 'lesson_types: [A, B, C, D]'));
  await assert.rejects(loadProjectProfile(root), (error) => {
    assert.equal(error.diagnostics[0].code, 'PROFILE_LESSON_TYPE_CONFLICT');
    assert.equal(error.diagnostics[0].path, 'content.lesson_types/D');
    return true;
  });
});

test('accepts declared project extensions and never writes the project snapshot', async (t) => {
  async function snapshot(root) {
    const entries = await readdir(root, { recursive: true, withFileTypes: true });
    const files = entries.filter((entry) => entry.isFile()).map((entry) => path.relative(root, path.join(entry.parentPath, entry.name))).sort();
    return Promise.all(files.map(async (file) => [file, (await readFile(path.join(root, file))).toString('base64')]));
  }
  const root = 'fixtures/projects/mbi';
  const before = await snapshot(root);
  const profile = await loadProjectProfile(root);
  const progress = await readProjectProgress(profile, [{
    id: '02B', project: profile.project, type: 'B', prerequisites: [], status: 'draft', extensions: { mbi: { knowledge_nodes: ['K02'], evidence_levels: ['L2'] } }
  }]);
  assert.deepEqual(progress.diagnostics, []);
  assert.deepEqual(await snapshot(root), before);

  const marRoot = 'fixtures/projects/mar';
  const marBefore = await snapshot(marRoot);
  const marProfile = await loadProjectProfile(marRoot);
  const marLesson = JSON.parse(await readFile('fixtures/mar-l01/lesson-source.json', 'utf8'));
  assert.equal((await readProjectProgress(marProfile, [marLesson])).adapter, 'mar-status-manifest');
  assert.deepEqual(await snapshot(marRoot), marBefore);

  const invalidRoot = await copyProfile(t);
  const invalidBefore = await snapshot(invalidRoot);
  await writeFile(path.join(invalidRoot, 'learning.yaml'), 'profile_version: 2\n');
  const invalidAfterInput = await snapshot(invalidRoot);
  await assert.rejects(loadProjectProfile(invalidRoot));
  assert.deepEqual(await snapshot(invalidRoot), invalidAfterInput);
  assert.notDeepEqual(invalidAfterInput, invalidBefore);
});

test('confines the Profile and every authority read to the project root', async (t) => {
  const root = await copyProfile(t);
  const outside = path.join(root, '..', 'outside.yaml');
  await writeFile(outside, await readFile(path.join(root, 'learning.yaml'), 'utf8'));
  await rm(path.join(root, 'learning.yaml'));
  await symlink(outside, path.join(root, 'learning.yaml'));
  await assert.rejects(loadProjectProfile(root), (error) => error.diagnostics[0].code === 'PROFILE_PATH_OUTSIDE_ROOT');
});

test('rejects non-string YAML keys and incomplete lesson type declarations', async (t) => {
  const root = await copyProfile(t, 'mar');
  const config = path.join(root, 'learning.yaml');
  const original = await readFile(config, 'utf8');
  await writeFile(config, original.replace('  agent: AGENTS.md', '  1: AGENTS.md'));
  await assert.rejects(loadProjectProfile(root), (error) => error.diagnostics[0].code === 'PROFILE_YAML_INVALID');
  await writeFile(config, original.replace('lesson_types: [原理型,', 'lesson_types: [原理,'));
  await assert.rejects(loadProjectProfile(root), (error) => error.diagnostics[0].code === 'PROFILE_LESSON_TYPE_CONFLICT');
});

test('requires declared extension schemas to exist', async (t) => {
  const root = await copyProfile(t);
  await rm(path.join(root, 'extensions/mbi.schema.json'));
  await assert.rejects(loadProjectProfile(root), (error) => error.diagnostics[0].code === 'EXTENSION_SCHEMA_MISSING');
});

test('matches the exact MBI script id and compares MAR publication versions', async (t) => {
  const mbiRoot = await copyProfile(t);
  const indexPath = path.join(mbiRoot, 'index.html');
  const index = await readFile(indexPath, 'utf8');
  await writeFile(indexPath, index.replace(' id="published-lessons"', ' data-id="published-lessons"'));
  const mbi = await readProjectProgress(await loadProjectProfile(mbiRoot));
  assert.deepEqual(mbi.diagnostics.map(({ code }) => code), ['PROGRESS_AUTHORITY_INVALID']);

  const marRoot = await copyProfile(t, 'mar');
  const statusPath = path.join(marRoot, 'STATUS.md');
  await writeFile(statusPath, (await readFile(statusPath, 'utf8')).replace('L01 v1.0 Published', 'L01 v2.0 Published'));
  const mar = await readProjectProgress(await loadProjectProfile(marRoot));
  assert.deepEqual(mar.diagnostics.map(({ code }) => code), ['PROGRESS_AUTHORITY_CONFLICT']);
});

test('turns malformed MAR unit entries into stable diagnostics', async (t) => {
  const root = await copyProfile(t, 'mar');
  await writeFile(path.join(root, 'docs/course-v2/manifest.json'), '{"schemaVersion":1,"units":[null]}');
  const progress = await readProjectProgress(await loadProjectProfile(root));
  assert.deepEqual(progress.diagnostics.map(({ code }) => code), ['PROGRESS_AUTHORITY_INVALID']);
});

test('validates extension values against the declared project Schema', async () => {
  const profile = await loadProjectProfile('fixtures/projects/mbi');
  const progress = await readProjectProgress(profile, [{
    id: '02B', project: profile.project, type: 'B', prerequisites: [], status: 'draft', extensions: { mbi: { evidence_level: 'L2' } }
  }]);
  assert.deepEqual(progress.diagnostics.map(({ code }) => code), ['LESSON_EXTENSION_INVALID']);
});
