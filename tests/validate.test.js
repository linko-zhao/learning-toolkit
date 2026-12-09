import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cp, mkdtemp, mkdir, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { candidateDigests } from './contract-helpers.js';
import { pathToFileURL } from 'node:url';

const cli = 'bin/learning-toolkit.mjs';

export async function createProject(t) {
  const parent = await mkdtemp(path.join(tmpdir(), 'learning-validate-'));
  const root = path.join(parent, 'project');
  await cp('fixtures/projects/mbi', root, { recursive: true });
  const lesson = path.join(root, 'content', '02B');
  await mkdir(lesson, { recursive: true });
  await writeFile(path.join(lesson, 'lesson-source.json'), JSON.stringify({
    schema_version: '1.0',
    project: 'modern-backend-infrastructure',
    id: '02B',
    type: 'A',
    title: 'Test lesson',
    objectives: ['Explain the mechanism'],
    prerequisites: ['02A'],
    body: 'content.md',
    sections: [
      { id: 'mechanism', heading: 'Mechanism', kind: 'mechanism' },
      { id: 'understanding', heading: 'Understanding', kind: 'acceptance' }
    ],
    resources: [],
    sources: 'sources.json',
    acceptance: ['understanding'],
    status: 'draft',
    extensions: {}
  }, null, 2));
  await writeFile(path.join(lesson, 'content.md'), '<a id="mechanism"></a>\n## Mechanism\n\nContent.\n\n<a id="understanding"></a>\n## Understanding\n\nQuestion?\n');
  await writeFile(path.join(lesson, 'sources.json'), JSON.stringify({
    schema_version: '1.0',
    sources: [{
      id: 'reference', title: 'Reference', url: 'https://example.com/source',
      retrieved_at: '2026-12-08', verification: 'document-confirmed'
    }]
  }));
  t.after(() => rm(parent, { recursive: true, force: true }));
  return { root, lesson };
}

export function runValidator(root, lesson, ...args) {
  const result = spawnSync(process.execPath, [cli, 'validate', '--profile', root, '--lesson', lesson, '--format', 'json', ...args], {
    cwd: process.cwd(), encoding: 'utf8', env: {
      ...process.env,
      NO_COLOR: '1',
      NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import=${pathToFileURL(path.resolve('tests/no-network.mjs')).href}`
    }
  });
  return { ...result, json: JSON.parse(result.stdout) };
}

test('validates a complete lesson through the CLI with stable empty diagnostics', async (t) => {
  const { root, lesson } = await createProject(t);
  const result = runValidator(root, path.join(lesson, 'lesson-source.json'));
  assert.equal(result.status, 0, result.stderr || JSON.stringify(result.json));
  assert.deepEqual(result.json, { diagnostics: [] });
  assert.equal(result.stderr, '');
});

test('reports metadata errors as sorted JSON and exits one without writes', async (t) => {
  const { root, lesson } = await createProject(t);
  const metadataPath = path.join(lesson, 'lesson-source.json');
  const before = await readFile(metadataPath, 'utf8');
  const metadata = JSON.parse(before);
  metadata.schema_version = '2.0';
  await writeFile(metadataPath, JSON.stringify(metadata, null, 2));
  const result = runValidator(root, metadataPath);
  assert.equal(result.status, 1);
  assert.deepEqual(result.json, {
    diagnostics: [{
      code: 'SOURCE_VERSION_UNSUPPORTED', severity: 'error', file: 'content/02B/lesson-source.json', line: 2, column: 21,
      message: 'Unsupported Source version: 2.0', hint: 'Correct the reported input and validate again.'
    }]
  });
  assert.equal(await readFile(metadataPath, 'utf8'), JSON.stringify(metadata, null, 2));
  assert.equal(before.includes('2.0'), false);
});

test('checks resource existence, allowed roots, source references and orphan status', async (t) => {
  const { root, lesson } = await createProject(t);
  const metadataPath = path.join(lesson, 'lesson-source.json');
  const metadata = JSON.parse(await readFile(metadataPath, 'utf8'));
  metadata.resources.push({
    id: 'model', kind: 'asset', path: 'samples/model.js', description: 'Model', source_ids: ['missing']
  });
  await writeFile(metadataPath, JSON.stringify(metadata));
  let result = runValidator(root, metadataPath);
  assert.equal(result.status, 1);
  assert.deepEqual(result.json.diagnostics.map(({ code }) => code), ['RESOURCE_MISSING', 'RESOURCE_ORPHAN', 'SOURCE_REFERENCE_MISSING']);

  await mkdir(path.join(root, 'samples'), { recursive: true });
  await writeFile(path.join(root, 'samples', 'model.js'), 'export const model = true;\n');
  result = runValidator(root, metadataPath);
  assert.equal(result.status, 1);
  assert.deepEqual(result.json.diagnostics.map(({ code, severity }) => ({ code, severity })), [
    { code: 'RESOURCE_ORPHAN', severity: 'warning' },
    { code: 'SOURCE_REFERENCE_MISSING', severity: 'error' }
  ]);

  metadata.resources[0].source_ids = ['reference'];
  metadata.resources[0].path = 'docs/model.js';
  await writeFile(metadataPath, JSON.stringify(metadata));
  await mkdir(path.join(root, 'docs'), { recursive: true });
  await writeFile(path.join(root, 'docs', 'model.js'), 'export {};\n');
  result = runValidator(root, metadataPath);
  assert.deepEqual(result.json.diagnostics.map(({ code }) => code), ['RESOURCE_ORPHAN', 'RESOURCE_ROOT_FORBIDDEN']);
});

test('rejects encoded and symlink resource escapes and unsafe SVG', async (t) => {
  const { root, lesson } = await createProject(t);
  const metadataPath = path.join(lesson, 'lesson-source.json');
  const metadata = JSON.parse(await readFile(metadataPath, 'utf8'));
  metadata.resources.push({
    id: 'diagram', kind: 'diagram', path: 'samples/diagram.svg', description: 'Diagram', source_ids: ['reference'],
    format: 'svg', question: 'How?', alt: 'A diagram'
  });
  await writeFile(metadataPath, JSON.stringify(metadata, null, 2));
  await mkdir(path.join(root, 'samples'));
  await writeFile(path.join(root, 'samples', 'diagram.svg'), '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><text>unsafe</text></svg>');
  let result = runValidator(root, metadataPath);
  assert.deepEqual(result.json.diagnostics.map(({ code }) => code), ['RESOURCE_ORPHAN', 'SVG_UNSAFE']);
  await writeFile(path.join(root, 'samples', 'diagram.svg'), '<svg xmlns="http://www.w3.org/2000/svg"><style>url(&#x6a;avascript:alert(1))</style></svg>');
  result = runValidator(root, metadataPath);
  assert.ok(result.json.diagnostics.some(({ code }) => code === 'SVG_UNSAFE'));
  metadata.resources[0].kind = 'asset';
  delete metadata.resources[0].format;
  await writeFile(metadataPath, JSON.stringify(metadata));
  result = runValidator(root, metadataPath);
  assert.ok(result.json.diagnostics.some(({ code }) => code === 'SVG_UNSAFE'));

  metadata.resources[0].path = 'samples/%2e%2e/outside.svg';
  await writeFile(metadataPath, JSON.stringify(metadata));
  result = runValidator(root, metadataPath);
  assert.ok(result.json.diagnostics.some(({ code }) => code === 'PATH_OUTSIDE_ROOT'));

  metadata.resources[0].path = 'samples/linked.svg';
  await writeFile(metadataPath, JSON.stringify(metadata));
  await symlink(path.join(root, '..', 'outside.svg'), path.join(root, 'samples', 'linked.svg'));
  await writeFile(path.join(root, '..', 'outside.svg'), '<svg/>');
  result = runValidator(root, metadataPath);
  assert.ok(result.json.diagnostics.some(({ code }) => code === 'PATH_OUTSIDE_ROOT'));
});

test('validates a content directory and diagnoses duplicate IDs and missing prerequisites', async (t) => {
  const { root, lesson } = await createProject(t);
  const duplicate = path.join(root, 'content', '02C');
  await cp(lesson, duplicate, { recursive: true });
  const metadataPath = path.join(lesson, 'lesson-source.json');
  const metadata = JSON.parse(await readFile(metadataPath, 'utf8'));
  metadata.prerequisites = ['MISSING'];
  await writeFile(metadataPath, JSON.stringify(metadata));
  const result = runValidator(root, path.join(root, 'content'));
  assert.equal(result.status, 1);
  assert.deepEqual(result.json.diagnostics.map(({ code }) => code), ['PREREQUISITE_MISSING', 'LESSON_ID_DUPLICATE']);
  const single = runValidator(root, metadataPath);
  assert.deepEqual(single.json.diagnostics.map(({ code }) => code), ['PREREQUISITE_MISSING', 'LESSON_ID_DUPLICATE']);
});

test('uses sibling metadata only as an index during single-lesson validation', async (t) => {
  const { root, lesson } = await createProject(t);
  const sibling = path.join(root, 'content', '02C');
  await cp(lesson, sibling, { recursive: true });
  const siblingMetadata = path.join(sibling, 'lesson-source.json');
  const metadata = JSON.parse(await readFile(siblingMetadata, 'utf8'));
  metadata.id = '02C';
  await writeFile(siblingMetadata, JSON.stringify(metadata));
  await writeFile(path.join(sibling, 'content.md'), '<script>not the selected lesson</script>');
  const result = runValidator(root, path.join(lesson, 'lesson-source.json'));
  assert.equal(result.status, 0, JSON.stringify(result.json));
});

test('keeps null metadata and malformed sources as located content errors', async (t) => {
  const { root, lesson } = await createProject(t);
  const metadataPath = path.join(lesson, 'lesson-source.json');
  await writeFile(metadataPath, 'null\n');
  let result = runValidator(root, metadataPath);
  assert.equal(result.status, 1);
  assert.equal(result.json.diagnostics[0].code, 'SOURCE_SCHEMA_INVALID');
  await writeFile(metadataPath, JSON.stringify({
    schema_version: '1.0', project: 'modern-backend-infrastructure', id: '02B', type: 'A', title: 'Test',
    objectives: ['Explain'], prerequisites: ['02A'], body: 'content.md',
    sections: [{ id: 'mechanism', heading: 'Mechanism' }, { id: 'understanding', heading: 'Understanding', kind: 'acceptance' }],
    resources: [], sources: 'sources.json', acceptance: ['understanding'], status: 'draft', extensions: {}
  }));
  await writeFile(path.join(lesson, 'sources.json'), '{\n  "schema_version": "1.0",\n  "sources": [\n}');
  result = runValidator(root, metadataPath);
  assert.equal(result.status, 1);
  assert.equal(result.json.diagnostics[0].code, 'JSON_INVALID');
  assert.equal(result.json.diagnostics[0].line, 4);
});

test('confines lessons to content roots and never writes or executes declared commands', async (t) => {
  const { root, lesson } = await createProject(t);
  const configPath = path.join(root, 'learning.yaml');
  const config = await readFile(configPath, 'utf8');
  await writeFile(configPath, config.replace('command: [node, scripts/validate.mjs]', `command: [node, -e, "require('fs').writeFileSync('executed', 'yes')"]`));
  const snapshot = async () => {
    const entries = await readdir(root, { recursive: true, withFileTypes: true });
    return Promise.all(entries.filter((entry) => entry.isFile()).map(async (entry) => {
      const file = path.join(entry.parentPath, entry.name);
      return [path.relative(root, file), (await readFile(file)).toString('base64')];
    }));
  };
  const before = await snapshot();
  const result = runValidator(root, path.join(lesson, 'lesson-source.json'));
  assert.equal(result.status, 0);
  assert.deepEqual(await snapshot(), before);

  const outside = path.join(root, 'docs', '02B');
  await cp(lesson, outside, { recursive: true });
  const escaped = runValidator(root, path.join(outside, 'lesson-source.json'));
  assert.equal(escaped.status, 1);
  assert.equal(escaped.json.diagnostics[0].code, 'CONTENT_ROOT_FORBIDDEN');
  const projectDirectory = runValidator(root, root);
  assert.equal(projectDirectory.json.diagnostics[0].code, 'CONTENT_ROOT_FORBIDDEN');

  await writeFile(configPath, config.replace('roots: [content]', 'roots: [content, linked-content]'));
  await mkdir(path.join(root, '..', 'external-content'));
  await symlink(path.join(root, '..', 'external-content'), path.join(root, 'linked-content'));
  const linked = runValidator(root, path.join(lesson, 'lesson-source.json'));
  assert.equal(linked.status, 1);
  assert.equal(linked.json.diagnostics[0].code, 'CONTENT_ROOT_FORBIDDEN');
});

test('rejects a reviewed lesson whose candidate digests do not match', async (t) => {
  const { root, lesson } = await createProject(t);
  const metadataPath = path.join(lesson, 'lesson-source.json');
  const metadata = JSON.parse(await readFile(metadataPath, 'utf8'));
  metadata.status = 'reviewed';
  metadata.review = 'review.json';
  await writeFile(metadataPath, JSON.stringify(metadata));
  await writeFile(path.join(lesson, 'review.json'), JSON.stringify({
    schema_version: '1.0', report: 'review.md', report_sha256: createHash('sha256').update('# Independent review\n').digest('hex'), reviewer: 'independent', reviewed_at: '2026-12-08T12:00:00Z', outcome: 'pass',
    candidate: { metadata_sha256: '0'.repeat(64), body_sha256: '0'.repeat(64), sources_sha256: '0'.repeat(64), resources: {} }
  }));
  await writeFile(path.join(lesson, 'review.md'), '# Independent review\n');
  const result = runValidator(root, metadataPath);
  assert.equal(result.status, 1);
  assert.ok(result.json.diagnostics.some(({ code }) => code === 'REVIEW_CANDIDATE_MISMATCH'));
});

test('rejects a changed review report even when candidate digests match', async (t) => {
  const { root, lesson } = await createProject(t);
  const metadataPath = path.join(lesson, 'lesson-source.json');
  const metadata = JSON.parse(await readFile(metadataPath, 'utf8'));
  metadata.status = 'reviewed';
  metadata.review = 'review.json';
  await writeFile(metadataPath, JSON.stringify(metadata));
  await writeFile(path.join(lesson, 'review.md'), '# Replacement report\n');
  await writeFile(path.join(lesson, 'review.json'), JSON.stringify({
    schema_version: '1.0', report: 'review.md', report_sha256: '0'.repeat(64), reviewer: 'independent', reviewed_at: '2026-12-08T12:00:00Z', outcome: 'pass',
    candidate: candidateDigests({
      metadata,
      body: await readFile(path.join(lesson, 'content.md')),
      sources: await readFile(path.join(lesson, 'sources.json')),
      resources: {}
    })
  }));
  const result = runValidator(root, metadataPath);
  assert.equal(result.status, 1);
  assert.ok(result.json.diagnostics.some(({ code }) => code === 'REVIEW_REPORT_MISMATCH'));
});

test('checks anchors in referenced Markdown files', async (t) => {
  const { root, lesson } = await createProject(t);
  const other = path.join(root, 'content', '02C');
  await cp(lesson, other, { recursive: true });
  const otherMetadataPath = path.join(other, 'lesson-source.json');
  const otherMetadata = JSON.parse(await readFile(otherMetadataPath, 'utf8'));
  otherMetadata.id = '02C';
  otherMetadata.prerequisites = ['02B'];
  await writeFile(otherMetadataPath, JSON.stringify(otherMetadata));
  await writeFile(path.join(lesson, 'content.md'), `${await readFile(path.join(lesson, 'content.md'), 'utf8')}\n[other](../02C/content.md#absent)\n`);
  const result = runValidator(root, path.join(root, 'content'));
  assert.equal(result.status, 1);
  assert.ok(result.json.diagnostics.some(({ code, file }) => code === 'REFERENCE_ANCHOR_MISSING' && file === 'content/02B/content.md'), JSON.stringify(result.json));
});

test('uses exit two for invocation errors and enforces the body size limit', async (t) => {
  const invalid = spawnSync(process.execPath, [cli, 'validate', '--profile', 'fixtures/projects/mbi'], { encoding: 'utf8' });
  assert.equal(invalid.status, 2);
  assert.equal(JSON.parse(invalid.stdout).diagnostics[0].code, 'CLI_USAGE');

  const { root, lesson } = await createProject(t);
  await writeFile(path.join(lesson, 'content.md'), `<!--${'x'.repeat(5 * 1024 * 1024)}-->`);
  const result = runValidator(root, path.join(lesson, 'lesson-source.json'));
  assert.equal(result.status, 1);
  assert.ok(result.json.diagnostics.some(({ code }) => code === 'BODY_TOO_LARGE'));
  await writeFile(path.join(lesson, 'content.md'), `${'> '.repeat(101)}deep\n`);
  const deep = runValidator(root, path.join(lesson, 'lesson-source.json'));
  assert.ok(deep.json.diagnostics.some(({ code }) => code === 'MARKDOWN_DEPTH_EXCEEDED'));
});

test('rejects executable HTML and dangerous Markdown protocols with source positions', async (t) => {
  const { root, lesson } = await createProject(t);
  await writeFile(path.join(lesson, 'content.md'), '<script>alert(1)</script>\n\n[run](javascript:alert(1))\n\n![pixel](data:image/svg+xml;base64,AAAA)\n');
  const result = runValidator(root, path.join(lesson, 'lesson-source.json'));
  assert.equal(result.status, 1);
  assert.deepEqual(result.json.diagnostics.map(({ code, file, line }) => ({ code, file, line })), [
    { code: 'MARKDOWN_HTML_FORBIDDEN', file: 'content/02B/content.md', line: 1 },
    { code: 'SECTION_MAPPING_MISMATCH', file: 'content/02B/content.md', line: 1 },
    { code: 'SECTION_MAPPING_MISMATCH', file: 'content/02B/content.md', line: 1 },
    { code: 'MARKDOWN_URL_FORBIDDEN', file: 'content/02B/content.md', line: 3 },
    { code: 'MARKDOWN_URL_FORBIDDEN', file: 'content/02B/content.md', line: 5 }
  ]);
});
