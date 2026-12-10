import { readFile } from 'node:fs/promises';
import Ajv2020 from 'ajv/dist/2020.js';
import { parse } from 'parse5';
import { parseJson } from './json.js';
import { realpathInside } from './paths.js';

const ajv = new Ajv2020({ allErrors: true, strict: true });

function diagnostic(code, location, message) {
  return { code, path: location, message };
}

async function readMbiProgress(profile) {
  const location = profile.progress.authority;
  const html = await readFile(await realpathInside(profile.root, location), 'utf8');
  const matches = [];
  const pending = [parse(html, { sourceCodeLocationInfo: true })];
  while (pending.length) {
    const node = pending.pop();
    if (node.attrs?.some(({ name, value }) => name === 'id' && value === 'published-lessons')) matches.push(node);
    for (const child of node.childNodes ?? []) pending.push(child);
  }
  if (matches.length !== 1 || matches[0].tagName !== 'script' || !matches[0].sourceCodeLocation?.endTag ||
      matches[0].namespaceURI !== 'http://www.w3.org/1999/xhtml' ||
      !matches[0].attrs.some(({ name, value }) => name === 'type' && value.toLowerCase() === 'application/json')) {
    return { published: [], diagnostics: [diagnostic('PROGRESS_AUTHORITY_INVALID', location, 'Expected exactly one published-lessons JSON script')] };
  }
  try {
    const { value: manifest } = parseJson(matches[0].childNodes[0]?.value ?? '', location);
    if (!manifest || Array.isArray(manifest) || typeof manifest !== 'object') throw new Error('Invalid manifest');
    const published = Object.entries(manifest).map(([id, lesson]) => {
      if (typeof lesson?.path !== 'string' || (Object.hasOwn(lesson, 'id') && lesson.id !== id)) throw new Error('Invalid entry');
      return { ...lesson, id };
    });
    return { published, diagnostics: [] };
  } catch {
    return { published: [], diagnostics: [diagnostic('PROGRESS_AUTHORITY_INVALID', location, 'Invalid published-lessons JSON')] };
  }
}

export async function readProjectProgress(profile, lessons = [], contentReady = new Set()) {
  const result = profile.progress.adapter === 'mbi-published-lessons'
    ? await readMbiProgress(profile)
    : await readMarProgress(profile);
  const publishedIds = new Set(result.published.map(({ id }) => id));
  const extensionValidators = new Map();
  for (const lesson of lessons) {
    if (!profile.content.lesson_types.includes(lesson.type)) {
      result.diagnostics.push(diagnostic('LESSON_TYPE_UNKNOWN', `lessons/${lesson.id}/type`, `Unknown lesson type: ${lesson.type}`));
    }
    for (const extension of Object.keys(lesson.extensions)) {
      if (!Object.hasOwn(profile.extensions, extension)) {
        result.diagnostics.push(diagnostic('LESSON_EXTENSION_UNKNOWN', `lessons/${lesson.id}/extensions/${extension}`, `Undeclared lesson extension: ${extension}`));
        continue;
      }
      if (!extensionValidators.has(extension)) {
        const schemaPath = await realpathInside(profile.root, profile.extensions[extension]);
        extensionValidators.set(extension, ajv.compile(JSON.parse(await readFile(schemaPath, 'utf8'))));
      }
      if (!extensionValidators.get(extension)(lesson.extensions[extension])) {
        result.diagnostics.push(diagnostic('LESSON_EXTENSION_INVALID', `lessons/${lesson.id}/extensions/${extension}`, `Extension ${extension} does not match its local Schema`));
      }
    }
    if (lesson.project !== profile.project) {
      result.diagnostics.push(diagnostic('LESSON_PROJECT_MISMATCH', `lessons/${lesson.id}/project`, `Lesson project ${lesson.project} does not match ${profile.project}`));
    }
    if (publishedIds.has(lesson.id) && lesson.status !== 'content-ready') {
      result.diagnostics.push(diagnostic(
        'PUBLISHED_CONTENT_NOT_READY',
        `lessons/${lesson.id}/status`,
        `Published lesson ${lesson.id} has content status ${lesson.status}`
      ));
    }
    for (const prerequisite of lesson.prerequisites) {
      if (!publishedIds.has(prerequisite) && !contentReady.has(prerequisite)) {
        result.diagnostics.push(diagnostic(
          'PREREQUISITE_INCOMPLETE',
          `lessons/${lesson.id}/prerequisites/${prerequisite}`,
          `Prerequisite ${prerequisite} is neither published nor validated as Content Ready`
        ));
      }
    }
  }
  const byId = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  const complete = new Set();
  const active = [];
  function visit(id) {
    if (complete.has(id)) return;
    const start = active.indexOf(id);
    if (start !== -1) {
      const cycle = [...active.slice(start), id];
      result.diagnostics.push(diagnostic('PREREQUISITE_CYCLE', `lessons/${id}/prerequisites`, `Prerequisite cycle: ${cycle.join(' -> ')}`));
      return;
    }
    const lesson = byId.get(id);
    if (!lesson) return;
    active.push(id);
    for (const prerequisite of lesson.prerequisites) visit(prerequisite);
    active.pop();
    complete.add(id);
  }
  for (const { id } of lessons) visit(id);
  return { adapter: profile.progress.adapter, ...result };
}

async function readMarProgress(profile) {
  const statusPath = profile.progress.authority;
  const manifestPath = profile.progress.release_record;
  const [status, manifestText] = await Promise.all([
    realpathInside(profile.root, statusPath).then((file) => readFile(file, 'utf8')),
    realpathInside(profile.root, manifestPath).then((file) => readFile(file, 'utf8'))
  ]);
  const diagnostics = [];
  let manifest;
  try {
    manifest = parseJson(manifestText, manifestPath).value;
    if (manifest?.schemaVersion !== 1 || !Array.isArray(manifest.units) || manifest.units.some((unit) =>
      !unit || typeof unit.id !== 'string' || typeof unit.version !== 'string' || typeof unit.status !== 'string')) {
      throw new Error('Invalid units');
    }
  } catch {
    return { published: [], diagnostics: [diagnostic('PROGRESS_AUTHORITY_INVALID', manifestPath, 'Invalid MAR release manifest')] };
  }
  const published = manifest.units.filter((unit) => unit.status === 'published');
  const manifestIds = published.map(({ id, version }) => `${id}@${version}`).sort();
  const statusIds = [...status.matchAll(/\*\*(L\d+)\s+v([^\s*]+)\s+Published\*\*/g)].map((match) => `${match[1]}@${match[2]}`).sort();
  if (new Set(manifest.units.map(({ id }) => id)).size !== manifest.units.length ||
      new Set(statusIds.map((record) => record.split('@', 1)[0])).size !== statusIds.length) {
    return { published: [], diagnostics: [diagnostic('PROGRESS_AUTHORITY_CONFLICT', `${statusPath} + ${manifestPath}`, 'Duplicate course IDs in MAR progress authorities')] };
  }
  if (JSON.stringify(manifestIds) !== JSON.stringify(statusIds)) {
    diagnostics.push(diagnostic(
      'PROGRESS_AUTHORITY_CONFLICT',
      `${statusPath} + ${manifestPath}`,
      `STATUS publishes [${statusIds.join(', ')}], manifest publishes [${manifestIds.join(', ')}]`
    ));
  }
  return { published, diagnostics };
}
