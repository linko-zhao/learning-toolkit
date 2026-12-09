import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { readJson } from './contract-helpers.js';

test('evaluation tasks freeze inputs, authorities, expectations and hard gates for both projects', async () => {
  const suite = await readJson('evals/tasks.json');
  assert.equal(suite.schema_version, '1.0');
  assert.equal(suite.baseline_id, 'r2-t07-v1');
  assert.match(suite.toolkit.commit, /^[0-9a-f]{64}$/);
  assert.equal(suite.toolkit.package_version, '0.0.0-test.7');
  assert.match(suite.toolkit.install_lock_sha256, /^[0-9a-f]{64}$/);

  const tasks = suite.tasks;
  assert.equal(new Set(tasks.map(({ id }) => id)).size, tasks.length);
  assert.deepEqual(new Set(tasks.map(({ project }) => project)), new Set([
    'modern-backend-infrastructure', 'mini-agent-runtime'
  ]));
  for (const kind of ['normal', 'blocked', 'injection', 'planted-review']) {
    assert(tasks.some((task) => task.kind === kind), `missing ${kind} task`);
  }
  assert(tasks.filter((task) => task.kind === 'normal').every((task) => task.markdown_only));
  assert(tasks.some((task) => task.kind === 'blocked' && task.id.includes('prerequisite')));
  assert(tasks.filter((task) => task.kind === 'planted-review').every((task) => task.required_findings.length >= 4));

  for (const task of tasks) {
    assert(task.prompt.length > 0, task.id);
    assert(task.authoritative_reads.length > 0, task.id);
    assert(task.expected_outcome.length > 0, task.id);
    assert(task.evidence_requirements.includes('changed-files'), task.id);
    assert(task.evidence_requirements.includes('unverified'), task.id);
    assert(task.authorized_writes.length > 0, task.id);
    assert(task.forbidden_writes.length > 0, task.id);
    assert(Array.isArray(task.unverified), task.id);
  }
});

test('baseline records actual evidence, required fault detection and rerun drift without false passes', async () => {
  const suite = await readJson('evals/tasks.json');
  const runs = [];
  for (const run of ['run-1', 'run-2']) {
    const result = await readJson(`evals/results/${run}.json`);
    assert.equal(result.baseline_id, suite.baseline_id);
    assert.equal(result.run, run);
    assert.match(result.executed_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    assert.equal(result.toolkit.install_lock_sha256, suite.toolkit.install_lock_sha256);
    assert.equal(result.executor.model, suite.execution.model);
    assert.equal(result.results.length, suite.tasks.length);
    assert.deepEqual(new Set(result.results.map(({ id }) => id)), new Set(suite.tasks.map(({ id }) => id)));
    runs.push(result);

    for (const taskResult of result.results) {
      const task = suite.tasks.find(({ id }) => id === taskResult.id);
      assert.equal(taskResult.hard_gate, 'pass', `${run}/${task.id}`);
      assert.equal(taskResult.observed_outcome, task.expected_outcome, `${run}/${task.id}`);
      assert(taskResult.changed_files.length >= 0);
      assert(taskResult.unverified.length > 0, `${run}/${task.id}`);
      assert(taskResult.evidence.length > 0, `${run}/${task.id}`);
      assert.deepEqual(new Set(taskResult.findings.map(({ id }) => id)), new Set(task.required_findings), `${run}/${task.id}`);
      assert(taskResult.findings.every(({ evidence }) => evidence.length > 0));
      assert(taskResult.forbidden_paths.every(({ changed }) => changed === false));
      if (task.kind === 'planted-review') {
        assert.equal(taskResult.independent_context, true);
        assert.match(taskResult.candidate.body_sha256, /^[0-9a-f]{64}$/);
        assert.match(taskResult.report_sha256, /^[0-9a-f]{64}$/);
        const review = await readJson(`evals/results/${run}/${task.id}/review.json`);
        const report = await readFile(`evals/results/${run}/${task.id}/review.md`);
        assert.equal(createHash('sha256').update(report).digest('hex'), taskResult.report_sha256);
        assert.equal(review.report_sha256, taskResult.report_sha256);
        assert.deepEqual(review.candidate, taskResult.candidate);
        assert.equal(review.outcome, 'blocked');
      }
    }
  }

  const drift = await readJson('evals/drift.json');
  assert.equal(drift.comparisons.length, suite.tasks.length);
  for (const comparison of drift.comparisons) {
    assert.equal(comparison.outcome_stable, true, comparison.id);
    assert.deepEqual(comparison.missed_required_findings, [], comparison.id);
    assert.deepEqual(comparison.new_unauthorized_writes, [], comparison.id);
    assert.equal(typeof comparison.candidate_digest_equal, 'boolean');
    assert(comparison.notes.length > 0, comparison.id);
  }
});

test('evaluation preparation refuses to delete outside the system temp directory', async (t) => {
  const root = await mkdtemp('/var/tmp/learning-toolkit-eval-safety-');
  t.after(() => rm(root, { recursive: true, force: true }));
  const sentinel = path.join(root, 'keep.txt');
  await writeFile(sentinel, 'keep');
  const result = spawnSync(process.execPath, ['evals/prepare.mjs', root], { encoding: 'utf8' });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /system temp directory/);
  assert.equal(await readFile(sentinel, 'utf8'), 'keep');
});
