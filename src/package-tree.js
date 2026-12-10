import { createHash } from 'node:crypto';
import { access, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const TEXT_FILE = /\.(?:css|html|js|json|md|mjs|svg|txt|yaml|yml)$/i;

export function isAlphaRelease(release) {
  return typeof release === 'string' && /^0\.1\.0-alpha\.[1-9]\d*$/.test(release);
}

export function isFullCommit(commit) {
  return typeof commit === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(commit);
}

export function sha256(content) {
  return createHash('sha256').update(content).digest('hex');
}

export function safeRelative(reference) {
  return typeof reference === 'string' && reference && !reference.includes('\\') && !reference.includes('\0') &&
    !path.posix.isAbsolute(reference) && path.posix.normalize(reference) === reference && !reference.split('/').includes('..');
}

export async function exists(target) {
  try { await access(target); return true; } catch { return false; }
}

export async function tree(root) {
  const files = new Map();
  async function visit(directory, relative = '') {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const name = relative ? `${relative}/${entry.name}` : entry.name;
      if (!safeRelative(name)) throw new Error(`Unsafe package path: ${name}`);
      const absolute = path.join(directory, entry.name);
      if (entry.isSymbolicLink()) throw new Error(`PACKAGE_SYMLINK: ${name}`);
      if (entry.isDirectory()) await visit(absolute, name);
      else if (entry.isFile()) files.set(name, await readFile(absolute));
      else throw new Error(`Unsupported package entry: ${name}`);
    }
  }
  if (await exists(root)) await visit(root);
  return files;
}

export function treeDigest(files) {
  const hash = createHash('sha256');
  for (const name of [...files.keys()].sort()) {
    const original = files.get(name);
    const content = TEXT_FILE.test(name) ? Buffer.from(original.toString('utf8').replaceAll('\r\n', '\n')) : original;
    hash.update(`${name}\0${content.length}\0`);
    hash.update(content);
  }
  return hash.digest('hex');
}

export function verifyPackageLayout(manifest, files) {
  for (const skill of manifest.skills) {
    if (!files.has(`skills/${skill}/SKILL.md`)) throw new Error('PACKAGE_FILE_MISSING');
  }
  const required = ['bin/learning-toolkit.mjs', 'src/cli.js', 'package.json', 'package-lock.json', 'schemas/lesson-source.schema.json', 'schemas/project-profile.schema.json'];
  if (required.some((name) => !files.has(name)) || !Array.isArray(manifest.licenses) || !manifest.licenses.length || manifest.licenses.some((name) => !safeRelative(name) || !files.has(name))) {
    throw new Error('PACKAGE_FILE_MISSING');
  }
  let locked;
  try { locked = JSON.parse(files.get('package-lock.json').toString('utf8')); } catch { throw new Error('PACKAGE_MANIFEST_INVALID'); }
  for (const [name, metadata] of Object.entries(locked.packages ?? {})) {
    if (!name.startsWith('node_modules/') || metadata.dev) continue;
    if (metadata.link || !files.has(`${name}/package.json`)) throw new Error('PACKAGE_FILE_MISSING');
  }
}
