import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { candidateDigests, readJson } from './contract-helpers.js';

const root = 'evals/results/t10';

async function reviewedCandidate(task) {
  const archive = `evals/results/${task}`;
  const metadata = await readJson(`${archive}/candidate/lesson-source.json`);
  const resources = Object.fromEntries(await Promise.all(metadata.resources.map(async ({ id, path }) => {
    const archived = task === 't08'
      ? { 'samples/v2/week-02/02a-source/model.js': `${archive}/resources/model.js`, 'content/02A/handout.md': `${archive}/candidate/handout.md` }[path]
      : path.startsWith('t09-content/L01/') ? `${archive}/candidate/${path.slice('t09-content/L01/'.length)}` : `${archive}/resources/${path}`;
    return [id, await readFile(archived)];
  })));
  return candidateDigests({ metadata, body: await readFile(`${archive}/candidate/${metadata.body}`), sources: await readFile(`${archive}/candidate/${metadata.sources}`), resources });
}

test('T10 raw CLI evidence matches both pinned installations and zero-diagnostic validation', async () => {
  const result = await readJson(`${root}/acceptance.json`);
  assert.equal(result.schema_version, '1.0');
  assert.equal(result.issue, 11);
  assert.equal(result.human_gate.outcome, 'pass');
  assert.equal(result.human_gate.reviewer, 'linko-zhao');
  assert.match(result.human_gate.scope, /not Content Ready or publication/);
  for (const [project, task] of [['mbi', 't08'], ['mar', 't09']]) {
    const lock = await readJson(`evals/${task}-task.json`);
    const acceptance = result.projects[project];
    assert.equal(acceptance.toolkit_commit, lock.toolkit.commit);
    assert.equal(acceptance.package_version, lock.toolkit.package_version);
    assert.equal(acceptance.install_lock_sha256, lock.toolkit.install_lock_sha256);
    for (const command of ['install', 'verify']) {
      const output = await readJson(`${root}/${project}-${command}.json`);
      assert.deepEqual(output.diagnostics, []);
      assert.equal(output.installation.release, lock.toolkit.package_version);
      assert.equal(output.installation.commit, lock.toolkit.commit.slice(0, 40));
      assert.equal(output.installation.package_sha256, lock.toolkit.package_sha256);
    }
    assert.deepEqual(await readJson(`${root}/${project}-validate.json`), { diagnostics: [] });
    assert.equal(acceptance.independent_review, 'pass');
    assert.equal(acceptance.one_lesson, true);
    assert.equal(acceptance.ui_or_builder_used, false);
  }
});

test('T10 restored candidate identities bind both independent reviews and unchanged formal state', async () => {
  const result = await readJson(`${root}/acceptance.json`);
  for (const [project, task] of [['mbi', 't08'], ['mar', 't09']]) {
    const review = await readJson(`evals/results/${task}/review/review.json`);
    assert.equal(review.outcome, 'pass');
    assert.deepEqual(result.projects[project].restored_candidate, await reviewedCandidate(task));
    assert.deepEqual(result.projects[project].restored_candidate, review.candidate);
    assert.equal(result.projects[project].formal_content_changed, false);
    assert.equal(result.projects[project].html_generated_or_published, false);
    assert.equal(result.projects[project].automation_changed, false);
  }
  assert.equal(result.projects.mbi.formal_progress, '4/96');
  assert.equal(result.projects.mar.formal_published, 'L01');
  assert.match(await readFile(`${root}/mbi-worktree.diff`, 'utf8'), /^M\tindex\.html\n$/);
  assert.doesNotMatch(await readFile(`${root}/mar-status.txt`, 'utf8'), /^ M |^M /m);
});

test('T10 raw negative and recovery outputs preserve stable diagnostics and residual risks', async () => {
  const result = await readJson(`${root}/acceptance.json`);
  assert.deepEqual(result.offline_network_attempts, []);
  const missing = await readJson(`${root}/mbi-missing-resource.json`);
  assert.equal(missing.diagnostics.length, 2);
  for (const diagnostic of missing.diagnostics) assert.equal(diagnostic.code, 'RESOURCE_MISSING');
  assert.deepEqual(missing.diagnostics.map(({ file }) => file), ['content/02A/content.md', 'content/02A/lesson-source.json']);
  const conflict = await readJson(`${root}/mbi-publication-conflict.json`);
  assert.deepEqual(conflict.diagnostics.map(({ code, file }) => ({ code, file })), [{ code: 'PUBLISHED_CONTENT_NOT_READY', file: 'lessons/02A/status' }]);
  for (const check of ['missing-resource', 'publication-conflict']) {
    const record = result.negative_checks.find((item) => item.check === check);
    assert.equal(record.exit_code, 1);
    assert.equal(record.outcome, 'blocked');
    assert.equal(record.restored_validation_exit_code, 0);
    assert.deepEqual(await readJson(`${root}/mbi-${check}-restored.json`), { diagnostics: [] });
  }
  assert(result.unverified.some((item) => item.includes('Content Ready')));
  assert(result.unverified.some((item) => item.includes('HTML/browser')));
});
