import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import {
  assertReviewCandidate,
  assertUniqueIds,
  candidateDigests,
  compileSchema,
  createValidator,
  readJson
} from './contract-helpers.js';

const validateSources = await createValidator('schemas/sources.schema.json');
const validateSource = await compileSchema(await readJson('schemas/lesson-source.schema.json'));
const validateSourceList = await compileSchema(await readJson('schemas/sources.schema.json'));
const validateReview = await compileSchema(await readJson('schemas/review.schema.json'));

for (const project of ['mbi-02a', 'mar-l01']) {
  test(`${project} pinned sources are valid`, async () => {
    const result = await validateSources(`fixtures/${project}/sources.json`);
    assert.equal(result.valid, true, JSON.stringify(result.errors));
  });
}

test('repository sources require fixed revision and original path', async () => {
  const fixture = await readJson('fixtures/mar-l01/sources.json');
  delete fixture.sources[0].path;
  assert.equal(validateSourceList(fixture), false);
});

test('02A fixture preserves the pinned manifest inputs and scenario IDs', async () => {
  const fixture = await readJson('fixtures/mbi-02a/lesson-source.json');
  const model = fixture.resources.find(({ id }) => id === 'queue-model');
  assert.deepEqual(model.parameters, {
    rate: [100, 200, 250, 500],
    slots: [1, 2, 8, 32],
    io: [1, 2, 4],
    longcmd: [0, 1, 2]
  });
  assert.deepEqual(model.scenarios, [
    'baseline', 'baseline-200', 'pool', 'io', 'io-four',
    'slow', 'slow-off', 'slow-io-two', 'pool-slow'
  ]);
});

test('executed evidence requires capture provenance', async () => {
  const fixture = await readJson('fixtures/mbi-02a/lesson-source.json');
  const evidence = fixture.resources.find(({ id }) => id === 'redis-probe-record');
  evidence.classification = 'executed';
  assert.equal(validateSource(fixture), false);
  assert.ok(validateSource.errors.some((error) => error.keyword === 'required'));
});

test('reviewed content requires a passing review bound to the complete candidate', async () => {
  const fixture = await readJson('fixtures/mar-l01/lesson-source.json');
  fixture.status = 'reviewed';
  assert.equal(validateSource(fixture), false);
  fixture.review = 'review.json';
  assert.equal(validateSource(fixture), true, JSON.stringify(validateSource.errors));

  const input = {
    metadata: fixture,
    body: await readFile('fixtures/mar-l01/content.md', 'utf8'),
    sources: await readFile('fixtures/mar-l01/sources.json', 'utf8'),
    resources: Object.fromEntries(fixture.resources.map(({ id, path }) => [id, `pinned resource: ${path}`]))
  };
  const review = {
    schema_version: '1.0',
    report: 'review.md',
    report_sha256: '0'.repeat(64),
    reviewer: 'independent-reviewer',
    reviewed_at: '2026-12-08T12:00:00Z',
    outcome: 'pass',
    candidate: candidateDigests(input)
  };
  assert.equal(validateReview(review), true, JSON.stringify(validateReview.errors));
  assert.doesNotThrow(() => assertReviewCandidate(fixture, review, input));
  fixture.status = 'content-ready';
  assert.doesNotThrow(() => assertReviewCandidate(fixture, review, input));
  fixture.status = 'reviewed';

  const mutations = [
    (candidate) => { candidate.metadata.objectives[0] += ' changed'; },
    (candidate) => { candidate.body += '\n'; },
    (candidate) => { candidate.sources += '\n'; },
    (candidate) => { candidate.resources['r0-playback'] += ' changed'; }
  ];
  for (const mutate of mutations) {
    const changed = structuredClone(input);
    mutate(changed);
    assert.throws(() => assertReviewCandidate(fixture, review, changed), /Candidate digest mismatch/);
  }
  delete review.candidate.resources['r0-go-tests'];
  assert.throws(() => assertReviewCandidate(fixture, review, input), /every declared resource/);
  fixture.published = true;
  assert.equal(validateSource(fixture), false);
});

test('both project extension values are checked by their local schemas', async () => {
  for (const [project, namespace] of [['mbi-02a', 'mbi'], ['mar-l01', 'mar']]) {
    const validateExtension = await compileSchema(await readJson(`schemas/extensions/${namespace}.schema.json`));
    const fixture = await readJson(`fixtures/${project}/lesson-source.json`);
    assert.equal(validateExtension(fixture.extensions[namespace]), true);
    fixture.extensions[namespace].knowledge_nodes = ['INVALID'];
    assert.equal(validateExtension(fixture.extensions[namespace]), false);
  }
});

test('diagram semantics and unknown resource kinds are validated', async () => {
  const fixture = await readJson('fixtures/mbi-02a/lesson-source.json');
  fixture.resources.push({
    id: 'waiting-diagram',
    kind: 'diagram',
    path: 'docs/v2/02a/diagram.svg',
    description: '三处等待关系图。',
    source_ids: ['mbi-queue-model'],
    format: 'svg',
    question: '等待发生在哪一层？',
    alt: '连接池、命令队列与慢命令之后的等待。'
  });
  assert.equal(validateSource(fixture), true, JSON.stringify(validateSource.errors));
  delete fixture.resources.at(-1).alt;
  assert.equal(validateSource(fixture), false);
  fixture.resources.at(-1).kind = 'unknown';
  assert.equal(validateSource(fixture), false);
});

test('drive-qualified resource paths are rejected lexically', async () => {
  const fixture = await readJson('fixtures/mbi-02a/lesson-source.json');
  fixture.resources[0].path = 'C:/course/model.js';
  assert.equal(validateSource(fixture), false);
});

test('duplicate semantic IDs and duplicate JSON keys are rejected explicitly', async () => {
  const fixture = await readJson('fixtures/mar-l01/lesson-source.json');
  fixture.sections.push(fixture.sections[0]);
  assert.throws(() => assertUniqueIds(fixture.sections, 'section'), /Duplicate section ID/);
  await assert.rejects(readJson('fixtures/invalid/duplicate-key.json'), /Duplicate JSON key: status/);
});
