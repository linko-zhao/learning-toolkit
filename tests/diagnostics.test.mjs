import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sortDiagnostics } from '../dist/diagnostics.js';

test('diagnostics use file, numeric source position and stable tie breakers', () => {
  const base = { file: 'a.md', code: 'MISSING', severity: 'error', message: '缺少附件' };
  const ordered = [
    { ...base, target: 'collapse' },
    { ...base, target: 'preview' },
    { ...base, line: 2, column: 3 },
    { ...base, line: 2, column: 3, message: '缺少附件 B' },
    { ...base, line: 2, column: 3, code: 'OTHER' },
    { ...base, line: 2, column: 10 },
    { ...base, line: 10 },
    { ...base, file: 'b.md', line: 1, severity: 'warning' },
  ];
  const reversed = Object.freeze([...ordered].reverse());
  assert.deepEqual(sortDiagnostics(reversed), ordered);
  assert.deepEqual(sortDiagnostics(ordered), ordered);
});
