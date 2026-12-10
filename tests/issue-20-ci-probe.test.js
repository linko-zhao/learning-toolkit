import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';

test('CI probe: missing validation arguments return the usage exit code', () => {
  const result = spawnSync(process.execPath, ['bin/learning-toolkit.mjs', 'validate', '--format', 'json'], { encoding: 'utf8' });
  assert.equal(result.status, 2);
  assert.equal(JSON.parse(result.stdout).diagnostics[0].code, 'CLI_USAGE');
});
