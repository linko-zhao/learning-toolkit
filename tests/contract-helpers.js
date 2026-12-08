import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { parseTree } from 'jsonc-parser';
import { canonicalize } from 'json-canonicalize';
import Ajv2020 from 'ajv/dist/2020.js';

export async function readJson(path) {
  const text = await readFile(path, 'utf8');
  const tree = parseTree(text, [], { allowTrailingComma: false, disallowComments: true });
  if (!tree) throw new Error(`Invalid JSON: ${path}`);

  function visit(node) {
    if (node.type === 'object') {
      const keys = new Set();
      for (const property of node.children) {
        const key = property.children[0].value;
        if (keys.has(key)) throw new Error(`Duplicate JSON key: ${key}`);
        keys.add(key);
      }
    }
    for (const child of node.children ?? []) visit(child);
  }
  visit(tree);
  return JSON.parse(text);
}

export async function compileSchema(schema) {
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false });
  return ajv.compile(schema);
}

export async function createValidator(schemaPath) {
  const schema = await readJson(schemaPath);
  const validate = await compileSchema(schema);
  return async (path) => {
    const value = await readJson(path);
    return { valid: validate(value), errors: validate.errors, value };
  };
}

export function candidateDigests({ metadata, body, sources, resources }) {
  const { status, review, ...contentMetadata } = metadata;
  const sha256 = (value) => createHash('sha256').update(value).digest('hex');
  return {
    metadata_sha256: sha256(canonicalize(contentMetadata)),
    body_sha256: sha256(body),
    sources_sha256: sha256(sources),
    resources: Object.fromEntries(Object.entries(resources).map(([id, value]) => [id, sha256(value)]))
  };
}

export function assertReviewCandidate(metadata, review, input) {
  if (['reviewed', 'content-ready'].includes(metadata.status) && review.outcome !== 'pass') {
    throw new Error('Reviewed content requires a passing independent review');
  }
  const expected = metadata.resources.map(({ id }) => id).sort();
  const actual = Object.keys(review.candidate.resources).sort();
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error('Review candidate must cover every declared resource');
  }
  if (JSON.stringify(review.candidate) !== JSON.stringify(candidateDigests(input))) {
    throw new Error('Candidate digest mismatch');
  }
}

export function assertUniqueIds(items, label) {
  const ids = items.map((item) => item.id);
  if (new Set(ids).size !== ids.length) throw new Error(`Duplicate ${label} ID`);
}
