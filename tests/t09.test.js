import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { candidateDigests, readJson } from './contract-helpers.js';

const archive = 'evals/results/t09';
const lesson = `${archive}/candidate`;
const projectLesson = 't09-content/L01/';

test('T09 independent pass binds the complete draft and original resources', async () => {
  const metadata = await readJson(`${lesson}/lesson-source.json`);
  const review = await readJson(`${archive}/review/review.json`);
  const resources = Object.fromEntries(await Promise.all(metadata.resources.map(async ({ id, path }) => {
    const file = path.startsWith(projectLesson)
      ? `${lesson}/${path.slice(projectLesson.length)}`
      : `${archive}/resources/${path}`;
    return [id, await readFile(file)];
  })));
  assert.equal(metadata.status, 'draft');
  assert.equal(review.outcome, 'pass');
  assert.deepEqual(review.candidate, candidateDigests({
    metadata,
    body: await readFile(`${lesson}/${metadata.body}`),
    sources: await readFile(`${lesson}/${metadata.sources}`),
    resources
  }));
  const report = await readFile(`${archive}/review/${review.report}`);
  assert.equal(review.report_sha256, createHash('sha256').update(report).digest('hex'));
});
