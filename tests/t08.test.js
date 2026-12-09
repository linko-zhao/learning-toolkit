import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { assertReviewCandidate, candidateDigests, readJson } from './contract-helpers.js';

const root = 'evals/results/t08';
const sha256 = (value) => createHash('sha256').update(value).digest('hex');

async function candidateInput() {
  const metadata = await readJson(`${root}/candidate/lesson-source.json`);
  return {
    metadata,
    body: await readFile(`${root}/candidate/content.md`),
    sources: await readFile(`${root}/candidate/sources.json`),
    resources: Object.fromEntries(await Promise.all(metadata.resources.map(async ({ id, path }) => {
      const archived = {
        'samples/v2/week-02/02a-source/model.js': `${root}/resources/model.js`,
        'content/02A/handout.md': `${root}/candidate/handout.md`
      }[path];
      assert(archived, `unmapped resource: ${path}`);
      return [id, await readFile(archived)];
    })))
  };
}

test('T08 final report binds the preserved candidate and actual passing result', async () => {
  const input = await candidateInput();
  const review = await readJson(`${root}/review/review.json`);
  const result = await readJson(`${root}/result.json`);
  assertReviewCandidate(input.metadata, review, input);
  assert.equal(review.outcome, 'pass');
  assert.equal(review.report_sha256, sha256(await readFile(`${root}/review/review.md`)));
  assert.deepEqual(result.candidate, candidateDigests(input));
  assert.equal(result.validation.exit_code, 0);
  assert.deepEqual(result.validation.diagnostics, []);
  assert.equal(result.hard_gate, 'pass');
  const firstReview = await readJson(`${root}/review-1/review.json`);
  assert.equal(firstReview.outcome, 'changes-required');
  assert.notEqual(firstReview.candidate.body_sha256, review.candidate.body_sha256);
});

test('T08 preserves the 144-combination model and evidence boundaries without execution claims', async () => {
  const mapping = await readJson(`${root}/semantic-mapping.json`);
  const input = await candidateInput();
  const body = input.body.toString('utf8');
  assert.equal(mapping.model.parameters.combinations, 144);
  assert.equal(mapping.model.executed_by_t08, false);
  assert(input.metadata.resources.some(({ id }) => id === mapping.model.resource_id));
  for (const text of ['100 条', '60 ms', 'FIFO', 'nearest rank', '144 组', '完整订单读链路', '未重新执行模型']) {
    assert(body.includes(text), `missing preserved semantic: ${text}`);
  }
  assert.deepEqual(mapping.evidence.map(({ level }) => level), ['L1', 'L2', 'L3']);
  assert.equal(mapping.sections.length, 7);
});

test('T08 records unchanged formal 4/96 publication and explicit unverified work', async () => {
  const task = await readJson('evals/t08-task.json');
  const result = await readJson(`${root}/result.json`);
  assert.equal(task.formal_index_sha256, result.formal_baseline.index_sha256);
  assert.equal(result.formal_baseline.progress, '4/96');
  assert.deepEqual(result.formal_baseline.published, ['01A', '01B', '01C', '02A']);
  assert.equal(result.formal_baseline.formal_lessons_samples_labs_changed, false);
  assert.equal(result.formal_baseline.generated_html, false);
  assert(result.unverified.some((item) => item.includes('Full learner-local order-read-chain L3')));
  assert(result.unverified.some((item) => item.includes('not executed')));
});
