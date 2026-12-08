import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compileSchema, createValidator, readJson } from './contract-helpers.js';

const validateSource = await createValidator('schemas/lesson-source.schema.json');

test('02A source fixture satisfies the v1 core contract', async () => {
  const result = await validateSource('fixtures/mbi-02a/lesson-source.json');
  assert.equal(result.valid, true, JSON.stringify(result.errors));
});

test('L01 source fixture satisfies the v1 core contract', async () => {
  const result = await validateSource('fixtures/mar-l01/lesson-source.json');
  assert.equal(result.valid, true, JSON.stringify(result.errors));
});

test('missing acceptance and unknown versions are rejected', async () => {
  const fixture = await readJson('fixtures/mar-l01/lesson-source.json');
  delete fixture.acceptance;
  fixture.schema_version = '2.0';
  const schema = await readJson('schemas/lesson-source.schema.json');
  const validate = await compileSchema(schema);
  assert.equal(validate(fixture), false);
  assert.ok(validate.errors.some((error) => error.keyword === 'required'));
  assert.ok(validate.errors.some((error) => error.keyword === 'const'));
});
