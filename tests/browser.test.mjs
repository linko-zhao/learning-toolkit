import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { buildFixture } from './browser/fixture.mjs';

test('browser gate isolates unchanged CLI output from every source file', (t) => {
  const work = mkdtempSync(join(tmpdir(), 'toolkit-isolation-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const preview = buildFixture(join(work, 'smoke'), true);
  assert.ok(existsSync(join(dirname(preview), 'status.svg')));
  const gate = join(work, 'gate');
  const moved = buildFixture(gate, false);
  assert.notEqual(basename(moved), basename(preview));
  assert.deepEqual(readdirSync(gate), [basename(dirname(moved))]);
  assert.deepEqual(readdirSync(dirname(moved)), [basename(moved)]);
  assert.deepEqual(readFileSync(moved), readFileSync(preview));
});
