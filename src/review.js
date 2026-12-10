import path from 'node:path';
import { readFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { canonicalize } from 'json-canonicalize';
import { diagnostic } from './diagnostics.js';
import { realpathInside } from './paths.js';
import { parseJson, JsonInputError } from './json.js';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');

export function candidateDigest({ metadata, bodyBuffer, sourcesBuffer, buffers }) {
  const { status, review, ...contentMetadata } = metadata;
  return {
    metadata_sha256: sha256(canonicalize(contentMetadata)),
    body_sha256: sha256(bodyBuffer),
    sources_sha256: sha256(sourcesBuffer),
    resources: Object.fromEntries(Object.entries(buffers).map(([id, value]) => [id, sha256(value)]))
  };
}

export async function validateReview({ root, lesson, validate }) {
  const { metadata, metadataPath, sourcesBuffer } = lesson;
  if (!metadata.review || sourcesBuffer === undefined) return [];
  const location = path.relative(root, metadataPath).split(path.sep).join('/');
  const reference = path.relative(root, path.resolve(path.dirname(metadataPath), metadata.review));
  let reviewPath;
  let review;
  try {
    reviewPath = await realpathInside(root, reference);
    if (!reviewPath) throw new Error('outside');
    if ((await stat(reviewPath)).size > 1024 * 1024) {
      return [diagnostic('REVIEW_TOO_LARGE', reference, 'Review record exceeds 1 MiB.')];
    }
    review = parseJson(await readFile(reviewPath, 'utf8'), reference).value;
  } catch (error) {
    return [diagnostic(error instanceof JsonInputError ? error.code : 'REVIEW_MISSING', error instanceof JsonInputError ? reference : location, error instanceof JsonInputError ? error.message : `Review record is unavailable: ${metadata.review}`, error instanceof JsonInputError ? error : {})];
  }
  if (!validate(review)) return [diagnostic('REVIEW_SCHEMA_INVALID', reference, 'Review record does not match Review v1.')];
  if (review.outcome !== 'pass') return [diagnostic('REVIEW_NOT_PASSED', reference, 'Reviewed content requires a passing independent review.')];
  const reportReference = path.relative(root, path.resolve(path.dirname(reviewPath), review.report));
  let reportBuffer;
  try {
    const reportPath = await realpathInside(root, reportReference);
    if (!reportPath || (await stat(reportPath)).size > 1024 * 1024) throw new Error('invalid report');
    reportBuffer = await readFile(reportPath);
  } catch {
    return [diagnostic('REVIEW_REPORT_MISSING', reference, `Review report is unavailable: ${review.report}`)];
  }
  if (sha256(reportBuffer) !== review.report_sha256) {
    return [diagnostic('REVIEW_REPORT_MISMATCH', reference, 'Review report digest does not match the recorded report bytes.')];
  }
  if (canonicalize(review.candidate) !== canonicalize(candidateDigest(lesson))) {
    return [diagnostic('REVIEW_CANDIDATE_MISMATCH', reference, 'Review candidate digests do not match the current complete lesson source.')];
  }
  return [];
}
