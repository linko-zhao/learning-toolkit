import path from 'node:path';
import { readFile, realpath, stat } from 'node:fs/promises';
import { diagnostic } from './diagnostics.js';
import { realpathInside } from './paths.js';

const MAX_RESOURCE_BYTES = 20 * 1024 * 1024;

export function decodePath(reference) {
  let decoded = reference;
  for (let count = 0; count < 5; count++) {
    let next;
    try {
      next = decodeURIComponent(decoded);
    } catch {
      return null;
    }
    if (next === decoded) return decoded;
    decoded = next;
  }
  return null;
}

export function unsafePath(reference) {
  const decoded = decodePath(reference);
  return decoded === null || /^(?:[A-Za-z]:|[\\/])/.test(decoded) || decoded.includes('\0') || /(?:^|[\\/])\.\.(?:[\\/]|$)/.test(decoded);
}

function unsafeSvg(text) {
  return /<!DOCTYPE|<!ENTITY|<\s*(?:script|foreignObject|iframe|object|embed|html)\b|\son[a-z-]+\s*=|\b(?:href|src)\s*=\s*["']\s*(?!#)[^"']*["']|url\(\s*["']?\s*(?!#)/i.test(text);
}

function targetPath(root, bodyPath, url) {
  if (!url || /^[A-Za-z][A-Za-z0-9+.-]*:/.test(url) || url.startsWith('//')) return null;
  const pathname = decodePath(url.split('#', 1)[0]);
  if (pathname === null || !pathname) return null;
  return path.resolve(path.dirname(bodyPath), pathname);
}

export async function validateResources({ profile, metadata, metadataPath, sources, bodyPath, markdown, file }) {
  const diagnostics = [];
  const root = profile.root;
  const sourceIds = new Set(sources.sources.map(({ id }) => id));
  const resourceIds = new Set();
  const buffers = {};
  const canonicalRoots = [];
  for (const allowed of profile.resources.roots) {
    try {
      canonicalRoots.push(await realpath(path.join(root, allowed)));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  for (const resource of metadata.resources) {
    const location = path.relative(root, metadataPath).split(path.sep).join('/');
    if (resourceIds.has(resource.id)) diagnostics.push(diagnostic('RESOURCE_ID_DUPLICATE', location, `Duplicate resource ID: ${resource.id}`));
    resourceIds.add(resource.id);
    for (const sourceId of resource.source_ids) {
      if (!sourceIds.has(sourceId)) diagnostics.push(diagnostic('SOURCE_REFERENCE_MISSING', location, `Resource ${resource.id} references unknown source ${sourceId}.`));
    }
    if (unsafePath(resource.path)) {
      diagnostics.push(diagnostic('PATH_OUTSIDE_ROOT', location, `Unsafe resource path: ${resource.path}`));
      continue;
    }
    const referenced = markdown.targets.some(({ url }) => targetPath(root, bodyPath, url) === path.resolve(root, resource.path)) || resource.source_ids.some((id) => {
      const source = sources.sources.find((item) => item.id === id);
      return source?.path === resource.path && markdown.targets.some(({ url }) => url === source.url);
    });
    if (!referenced) diagnostics.push(diagnostic('RESOURCE_ORPHAN', location, `Resource ${resource.id} is not referenced by the body or another declared source.`, { severity: 'warning' }));
    const allowedLexically = profile.resources.roots.some((allowed) => resource.path === allowed || resource.path.startsWith(`${allowed}/`));
    if (!allowedLexically) {
      diagnostics.push(diagnostic('RESOURCE_ROOT_FORBIDDEN', location, `Resource ${resource.id} is outside Profile resource roots: ${resource.path}`));
    }
    let resolved;
    let missing = false;
    try {
      resolved = await realpathInside(root, resource.path);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      missing = true;
    }
    if (!resolved || (allowedLexically && !canonicalRoots.some((allowed) => resolved === allowed || resolved.startsWith(`${allowed}${path.sep}`)))) {
      const code = !missing && allowedLexically ? 'PATH_OUTSIDE_ROOT' : 'RESOURCE_MISSING';
      if (allowedLexically) {
        diagnostics.push(diagnostic(code, location, `Resource ${resource.id} is unavailable or escapes its allowed root: ${resource.path}`));
      }
      continue;
    }
    const info = await stat(resolved);
    if (!info.isFile()) {
      diagnostics.push(diagnostic('RESOURCE_NOT_FILE', location, `Resource is not a regular file: ${resource.path}`));
      continue;
    }
    if (info.size > MAX_RESOURCE_BYTES) {
      diagnostics.push(diagnostic('RESOURCE_TOO_LARGE', location, `Resource ${resource.id} exceeds 20 MiB.`));
      continue;
    }
    buffers[resource.id] = await readFile(resolved);
    if (resource.format === 'svg' && unsafeSvg(buffers[resource.id].toString('utf8'))) {
      diagnostics.push(diagnostic('SVG_UNSAFE', resource.path, 'SVG contains a script, event, external reference, embedded HTML or entity.'));
    }
  }
  const sectionIds = new Set();
  for (const section of metadata.sections) {
    if (sectionIds.has(section.id)) diagnostics.push(diagnostic('SECTION_ID_DUPLICATE', file, `Duplicate section ID: ${section.id}`));
    sectionIds.add(section.id);
  }
  return { diagnostics, buffers };
}
