import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { canonicalize } from 'json-canonicalize';
import { diagnostic } from './diagnostics.js';
import { realpathInside } from './paths.js';
import { parseJson } from './json.js';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');

export async function validateReview({ root, lesson, validate }) {
  const { metadata, metadataPath, bodyText, sourcesText, buffers } = lesson;
  if (!metadata.review || sourcesText === undefined) return [];
  const location = path.relative(root, metadataPath).split(path.sep).join('/');
  const reference = path.relative(root, path.resolve(path.dirname(metadataPath), metadata.review));
  let reviewPath;
  let review;
  try {
    reviewPath = await realpathInside(root, reference);
    if (!reviewPath) throw new Error('outside');
    review = parseJson(await readFile(reviewPath, 'utf8'), reference).value;
  } catch {
    return [diagnostic('REVIEW_MISSING', location, `Review record is unavailable: ${metadata.review}`)];
  }
  if (!validate(review)) return [diagnostic('REVIEW_SCHEMA_INVALID', reference, 'Review record does not match Review v1.')];
  if (review.outcome !== 'pass') return [diagnostic('REVIEW_NOT_PASSED', reference, 'Reviewed content requires a passing independent review.')];
  const reportReference = path.relative(root, path.resolve(path.dirname(reviewPath), review.report));
  if (!await realpathInside(root, reportReference).catch(() => null)) {
    return [diagnostic('REVIEW_REPORT_MISSING', reference, `Review report is unavailable: ${review.report}`)];
  }
  const { status, review: _review, ...contentMetadata } = metadata;
  const expected = {
    metadata_sha256: sha256(canonicalize(contentMetadata)),
    body_sha256: sha256(bodyText),
    sources_sha256: sha256(sourcesText),
    resources: Object.fromEntries(Object.entries(buffers).map(([id, value]) => [id, sha256(value)]))
  };
  if (canonicalize(review.candidate) !== canonicalize(expected)) {
    return [diagnostic('REVIEW_CANDIDATE_MISMATCH', reference, 'Review candidate digests do not match the current complete lesson source.')];
  }
  return [];
}
