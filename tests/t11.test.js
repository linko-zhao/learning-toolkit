import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { readJson } from './contract-helpers.js';
import { createHash } from 'node:crypto';

const root = 'evals/results/t11';

test('T11 browser evidence covers every parameter combination without network or runtime errors', async () => {
  const evidence = await readJson(`${root}/browser-144.json`);
  assert.equal(evidence.browser, '141.0.7390.37');
  assert.equal(evidence.combinations, 144);
  assert.equal(evidence.results.length, 144);
  assert.deepEqual(evidence.network_requests, []);
  assert.deepEqual(evidence.errors, []);
  const combinations = new Set();
  for (const result of evidence.results) {
    combinations.add(`${result.rate}/${result.slots}/${result.io}/${result.longcmd}`);
    assert.equal(result.ok + result.timeout + result.rejected, 100);
    assert(result.steps > 0 && result.steps < 30);
  }
  assert.equal(combinations.size, 144);
});

test('T11 binds the original interactive asset and lossless capability mapping', async () => {
  const [metadata, sources, mapping, task] = await Promise.all([
    readJson(`${root}/candidate/lesson-source.json`),
    readJson(`${root}/candidate/sources.json`),
    readJson(`${root}/semantic-mapping.json`),
    readJson('evals/t11-task.json')
  ]);
  const interactive = metadata.resources.find(({ id }) => id === 'interactive-02a');
  assert.equal(interactive.kind, 'asset');
  assert.equal(interactive.path, 'samples/v2/week-02/02a.html');
  assert(sources.sources.some(({ id, revision }) => id === 'mbi-interactive-02a' && revision === task.course_commit));
  assert.equal(mapping.interactive_asset.sha256, task.interactive_asset.sha256);
  assert.equal(mapping.interactive_asset.modified, false);
  assert.equal(mapping.interactive_asset.renderer_implemented, false);
  assert.deepEqual(mapping.losses, []);
  const checksums = await readFile(`${root}/candidate/SHA256SUMS`, 'utf8');
  assert(checksums.startsWith(`${task.interactive_asset.sha256}  `));
  const body = await readFile(`${root}/candidate/content.md`, 'utf8');
  assert(body.includes('../../samples/v2/week-02/02a.html'));
  assert(body.includes('144 组 UI 参数组合'));
  assert(sources.sources.some(({ id, path }) => id === 'envoy-upstream-request' && path === 'source/common/router/upstream_request.cc'));
  const revisions = [...body.matchAll(/https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/([0-9a-f]+)\//g)].map(([, revision]) => revision);
  assert(revisions.length > 0);
  for (const revision of revisions) assert([40, 64].includes(revision.length), `non-pinned source revision: ${revision}`);
});

test('T11 upstream review manifest pins every original source object', async () => {
  const manifest = await readJson(`${root}/upstream-sources.json`);
  const candidate = await readJson(`${root}/candidate/sources.json`);
  assert.equal(manifest.sources.length, 33);
  assert.equal(new Set(manifest.sources.map(({ id }) => id)).size, 33);
  for (const source of manifest.sources) {
    assert.match(source.revision, /^[0-9a-f]{40}$/);
    assert.match(source.sha256, /^[0-9a-f]{64}$/);
    assert(source.bytes > 0);
    assert(candidate.sources.some(({ id, repository, revision, path }) => id === source.id && repository === source.repository && revision === source.revision && path === source.path));
  }
  assert.equal(manifest.release_sources.length, 6);
  for (const id of ['redis-8.12.1-release', 'valkey-9.1.0-release', 'valkey-9.1.0-rc1-release', 'valkey-9.2.1-release', 'valkey-pr-5366']) {
    const evidence = manifest.release_sources.find(source => source.id === id);
    assert(evidence, `missing release evidence: ${id}`);
    assert.match(evidence.sha256, /^[0-9a-f]{64}$/);
  }
});

test('T11 final pass binds candidate, owner signoff and unchanged formal scope', async () => {
  const [review, result] = await Promise.all([readJson(`${root}/review/review.json`), readJson(`${root}/result.json`)]);
  assert.equal(review.outcome, 'pass');
  assert.equal(review.report_sha256, createHash('sha256').update(await readFile(`${root}/review/review.md`)).digest('hex'));
  assert.deepEqual(result.candidate, review.candidate);
  assert.equal(result.validation.exit_code, 0);
  assert.deepEqual(result.validation.diagnostics, []);
  assert.equal(result.hard_gate, 'pass');
  assert.equal(result.course_owner_signoff.outcome, 'approved');
  assert.equal(result.formal_baseline.progress, '4/96');
  assert.deepEqual(result.formal_baseline.published, ['01A', '01B', '01C', '02A']);
  assert.equal(result.formal_baseline.formal_course_changed, false);
  assert.equal(result.formal_baseline.interactive_asset_changed, false);
  assert.deepEqual(result.review_history.map(({ outcome }) => outcome), ['changes-required', 'changes-required', 'blocked', 'changes-required', 'pass']);
});
