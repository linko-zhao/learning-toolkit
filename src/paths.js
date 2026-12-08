import { realpath } from 'node:fs/promises';
import path from 'node:path';

function inside(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
}

export function resolveInside(root, reference) {
  if (path.isAbsolute(reference)) return null;
  const resolved = path.resolve(root, reference);
  return inside(root, resolved) ? resolved : null;
}

export async function realpathInside(root, reference) {
  const resolved = resolveInside(root, reference);
  if (!resolved) return null;
  const canonical = await realpath(resolved);
  return inside(root, canonical) ? canonical : null;
}
