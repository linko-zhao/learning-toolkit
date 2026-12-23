import { realpath, stat } from 'node:fs/promises';
import path from 'node:path';

/** Only Markdown targets use URI encoding. Split before decoding so %23 stays in the filename. */
export function decodeLocalReference(target: string) {
  const hash = target.indexOf('#');
  return {
    pathname: decodeURIComponent(hash < 0 ? target : target.slice(0, hash)),
    fragment: hash < 0 ? undefined : decodeURIComponent(target.slice(hash + 1)),
  };
}

function requireInside(root: string, target: string): void {
  const relative = path.relative(root, target);
  if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
    throw new RangeError('Resource outside the allowed root');
  }
}

/**
 * Resolve a literal filename against its referring file, never against the root.
 * The caller supplies the Markdown file for resource links, or the config file
 * for script/style references, with the same allowed root in both cases.
 */
export async function identifyResource(
  filename: string,
  sourceFile: string,
  root = path.dirname(sourceFile),
) {
  // Apply the same portable path rules even when running on a POSIX host.
  if (!filename || filename.startsWith('/') || /[\\:\0]/.test(filename)) {
    throw new TypeError('Expected a relative local filename');
  }

  const target = path.resolve(path.dirname(sourceFile), filename);
  requireInside(root, target);
  const canonicalRoot = await realpath(root);
  const canonicalTarget = await realpath(target);
  requireInside(canonicalRoot, canonicalTarget);
  const info = await stat(canonicalTarget, { bigint: true });
  if (!info.isFile()) {
    throw new TypeError('Expected a regular file');
  }
  return { filename: canonicalTarget, identity: `${info.dev}:${info.ino}` };
}

export async function resolveResource(filename: string, sourceFile: string, root?: string) {
  return (await identifyResource(filename, sourceFile, root)).filename;
}
