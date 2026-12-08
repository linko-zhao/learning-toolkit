import { readFile } from 'node:fs/promises';
import Ajv2020 from 'ajv/dist/2020.js';
import { realpathInside } from './paths.js';

const ajv = new Ajv2020({ allErrors: true, strict: true });

function diagnostic(code, location, message) {
  return { code, path: location, message };
}

async function readMbiProgress(profile) {
  const location = profile.progress.authority;
  const html = await readFile(await realpathInside(profile.root, location), 'utf8');
  const match = html.match(/<script\b(?=[^>]*\sid\s*=\s*["']published-lessons["'])(?=[^>]*\stype\s*=\s*["']application\/json["'])[^>]*>([\s\S]*?)<\/script>/i);
  if (!match) {
    return { published: [], diagnostics: [diagnostic('PROGRESS_AUTHORITY_INVALID', location, 'Missing published-lessons JSON script')] };
  }
  try {
    const manifest = JSON.parse(match[1]);
    if (!manifest || Array.isArray(manifest) || typeof manifest !== 'object') throw new Error('Invalid manifest');
    const published = Object.entries(manifest).map(([id, lesson]) => ({ id, ...lesson }));
    if (published.some((lesson) => typeof lesson.path !== 'string')) throw new Error('Invalid entries');
    return { published, diagnostics: [] };
  } catch {
    return { published: [], diagnostics: [diagnostic('PROGRESS_AUTHORITY_INVALID', location, 'Invalid published-lessons JSON')] };
  }
}

export async function readProjectProgress(profile, lessons = []) {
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
      if (!publishedIds.has(prerequisite)) {
        result.diagnostics.push(diagnostic(
          'PREREQUISITE_INCOMPLETE',
          `lessons/${lesson.id}/prerequisites/${prerequisite}`,
          `Prerequisite ${prerequisite} is not published`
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
    manifest = JSON.parse(manifestText);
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
  if (JSON.stringify(manifestIds) !== JSON.stringify(statusIds)) {
    diagnostics.push(diagnostic(
      'PROGRESS_AUTHORITY_CONFLICT',
      `${statusPath} + ${manifestPath}`,
      `STATUS publishes [${statusIds.join(', ')}], manifest publishes [${manifestIds.join(', ')}]`
    ));
  }
  return { published, diagnostics };
}
