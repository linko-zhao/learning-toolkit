import path from 'node:path';
import { readFile, realpath, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { loadProjectProfile, ProfileError, readProjectProgress } from './profile.js';
import { parseJson, schemaPosition, JsonInputError, decodeUtf8 } from './json.js';
import { diagnostic, fromExisting, sortDiagnostics } from './diagnostics.js';
import { realpathInside } from './paths.js';
import { validateMarkdown } from './markdown.js';
import { validateResources } from './resources.js';
import { validateReview } from './review.js';

const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false });
const schemaRoot = fileURLToPath(new URL('../schemas/', import.meta.url));
const validateSource = ajv.compile(JSON.parse(await readFile(path.join(schemaRoot, 'lesson-source.schema.json'), 'utf8')));
const validateSources = ajv.compile(JSON.parse(await readFile(path.join(schemaRoot, 'sources.schema.json'), 'utf8')));
const validateReviewRecord = ajv.compile(JSON.parse(await readFile(path.join(schemaRoot, 'review.schema.json'), 'utf8')));

export async function validateLesson(profile, inputPath) {
  const root = await realpath(profile.root);
  const metadataPath = await realpath(inputPath);
  const relativeFile = path.relative(root, metadataPath).split(path.sep).join('/');
  const diagnostics = [];
  let metadata;
  let metadataText;
  let metadataTree;
  try {
    if ((await stat(metadataPath)).size > 1024 * 1024) {
      diagnostics.push(diagnostic('SOURCE_TOO_LARGE', relativeFile, 'Lesson metadata exceeds 1 MiB.'));
      return { diagnostics, lessons: [] };
    }
    metadataText = decodeUtf8(await readFile(metadataPath));
    ({ value: metadata, tree: metadataTree } = parseJson(metadataText, relativeFile));
  } catch (error) {
    if (error instanceof JsonInputError) {
      diagnostics.push(diagnostic(error.code, relativeFile, error.message, error));
    } else {
      diagnostics.push(diagnostic('SOURCE_NOT_FOUND', relativeFile, 'Lesson metadata cannot be read.'));
    }
    return { diagnostics, lessons: [] };
  }
  if (!metadata || Array.isArray(metadata) || typeof metadata !== 'object') {
    diagnostics.push(diagnostic('SOURCE_SCHEMA_INVALID', relativeFile, '/ must be an object', { line: 1, column: 1 }));
    return { diagnostics, lessons: [] };
  }
  if (metadata.schema_version !== '1.0') {
    const position = schemaPosition(metadataText, metadataTree, '/schema_version');
    diagnostics.push(diagnostic('SOURCE_VERSION_UNSUPPORTED', relativeFile, `Unsupported Source version: ${metadata.schema_version}`, position));
    return { diagnostics, lessons: [] };
  }
  if (!validateSource(metadata)) {
    for (const error of validateSource.errors) {
      const position = schemaPosition(metadataText, metadataTree, error.instancePath);
      diagnostics.push(diagnostic('SOURCE_SCHEMA_INVALID', relativeFile, `${error.instancePath || '/'} ${error.message}`, position));
    }
    return { diagnostics, lessons: [] };
  }
  const bodyReference = path.relative(root, path.resolve(path.dirname(metadataPath), metadata.body));
  let bodyPath;
  try {
    bodyPath = await realpathInside(root, bodyReference);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (!bodyPath) {
    diagnostics.push(diagnostic('BODY_MISSING', relativeFile, `Lesson body is unavailable: ${metadata.body}`));
    return { diagnostics, lessons: [] };
  }
  const bodyFile = path.relative(root, bodyPath).split(path.sep).join('/');
  if ((await stat(bodyPath)).size > 5 * 1024 * 1024) {
    diagnostics.push(diagnostic('BODY_TOO_LARGE', bodyFile, 'Markdown body exceeds 5 MiB.'));
    return { diagnostics, lessons: [] };
  }
  const bodyBuffer = await readFile(bodyPath);
  let bodyText;
  try {
    bodyText = decodeUtf8(bodyBuffer);
  } catch {
    diagnostics.push(diagnostic('BODY_ENCODING_INVALID', bodyFile, 'Markdown body must be valid UTF-8.'));
    return { diagnostics, lessons: [] };
  }
  const markdown = await validateMarkdown({ root, metadata, metadataPath, bodyPath, bodyText, file: bodyFile });
  diagnostics.push(...markdown.diagnostics);
  const sourcesReference = path.relative(root, path.resolve(path.dirname(metadataPath), metadata.sources));
  let sourcesPath;
  let sources;
  let sourcesText;
  let sourcesBuffer;
  try {
    sourcesPath = await realpathInside(root, sourcesReference);
    if (!sourcesPath) throw new Error('outside');
    if ((await stat(sourcesPath)).size > 1024 * 1024) {
      diagnostics.push(diagnostic('SOURCES_TOO_LARGE', sourcesReference, 'Source list exceeds 1 MiB.'));
    } else {
      sourcesBuffer = await readFile(sourcesPath);
      sourcesText = decodeUtf8(sourcesBuffer);
      sources = parseJson(sourcesText, sourcesReference).value;
    }
    if (sources && sources.schema_version !== '1.0') {
      diagnostics.push(diagnostic('SOURCES_VERSION_UNSUPPORTED', sourcesReference, `Unsupported sources version: ${sources.schema_version}`));
    } else if (sources && !validateSources(sources)) {
      diagnostics.push(diagnostic('SOURCES_SCHEMA_INVALID', sourcesReference, 'Source list does not match Sources v1.'));
    } else if (sources !== undefined && (!sources || Array.isArray(sources) || typeof sources !== 'object')) {
      diagnostics.push(diagnostic('SOURCES_SCHEMA_INVALID', sourcesReference, 'Source list must be an object.'));
    }
  } catch (error) {
    diagnostics.push(diagnostic(error instanceof JsonInputError ? error.code : 'SOURCES_MISSING', sourcesReference, `Lesson sources are unavailable: ${metadata.sources}`, error instanceof JsonInputError ? error : {}));
  }
  let buffers = {};
  if (sources && validateSources(sources)) {
    const ids = new Set();
    for (const source of sources.sources) {
      if (ids.has(source.id)) diagnostics.push(diagnostic('SOURCE_ID_DUPLICATE', sourcesReference, `Duplicate source ID: ${source.id}`));
      ids.add(source.id);
    }
    const resources = await validateResources({ profile, metadata, metadataPath, sources, bodyPath, markdown, file: relativeFile });
    diagnostics.push(...resources.diagnostics);
    buffers = resources.buffers;
  }
  const lesson = { metadata, metadataPath, metadataText, metadataTree, bodyPath, bodyText, bodyBuffer, sourcesText, sourcesBuffer, buffers, markdown };
  diagnostics.push(...await validateReview({ root, lesson, validate: validateReviewRecord }));
  return { diagnostics, lessons: [lesson] };
}

async function scanDirectory(directory, metadataName) {
  const paths = [];
  const pending = [directory];
  let entriesSeen = 0;
  while (pending.length) {
    const entries = await readdir(pending.pop(), { withFileTypes: true });
    for (const entry of entries) {
      entriesSeen++;
      if (entriesSeen > 10000) return { paths, tooMany: true };
      const target = path.join(directory, entry.parentPath ? path.relative(directory, entry.parentPath) : '', entry.name);
      if (entry.isDirectory()) pending.push(target);
      if (entry.isFile() && entry.name === metadataName) {
        paths.push(target);
        if (paths.length > 1000) return { paths, tooMany: true };
      }
    }
  }
  return { paths, tooMany: false };
}

function isInside(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
}

async function lessonPaths(profile, input) {
  const resolved = await realpath(path.resolve(input));
  if (!isInside(profile.root, resolved)) return { outside: true, paths: [] };
  const contentRoots = [];
  for (const reference of profile.content.roots) {
    try {
      const root = await realpath(path.join(profile.root, reference));
      if (!isInside(profile.root, root)) return { outside: true, paths: [] };
      contentRoots.push(root);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  const info = await stat(resolved);
  if (info.isFile()) {
    if (path.basename(resolved) !== profile.content.metadata || !contentRoots.some((root) => isInside(root, resolved))) {
      return { outside: true, paths: [] };
    }
    const paths = new Set();
    let tooMany = false;
    for (const root of contentRoots) {
      const result = await scanDirectory(root, profile.content.metadata);
      for (const file of result.paths) paths.add(file);
      tooMany ||= result.tooMany || paths.size > 1000;
    }
    return { selected: resolved, tooMany, paths: [...paths].sort().slice(0, 1000) };
  }
  if (!contentRoots.some((root) => isInside(root, resolved))) return { outside: true, paths: [] };
  const result = await scanDirectory(resolved, profile.content.metadata);
  return { tooMany: result.tooMany, paths: result.paths.sort().slice(0, 1000) };
}

async function readLessonIndex(metadataPath) {
  try {
    if ((await stat(metadataPath)).size > 1024 * 1024) return null;
    const { value } = parseJson(decodeUtf8(await readFile(metadataPath)));
    return value && !Array.isArray(value) && typeof value === 'object' && validateSource(value) ? { metadata: value, metadataPath } : null;
  } catch {
    return null;
  }
}

// Used by a projected workflow to check the original workspace without reading other lessons' bodies.
export async function findExistingLesson(profile, id) {
  let scanned = 0;
  for (const reference of profile.content.roots) {
    const root = await realpath(path.join(profile.root, reference)).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (!root) continue;
    if (!isInside(profile.root, root)) return { unsafe: true };
    const { paths, tooMany } = await scanDirectory(root, profile.content.metadata);
    scanned += paths.length;
    if (tooMany || scanned > 1000) return { unsafe: true };
    for (const file of paths) {
      if ((await readLessonIndex(file))?.metadata.id === id) return { existing: path.relative(profile.root, file) };
    }
  }
  return {};
}

export async function validate({ profile: profileInput, lesson }) {
  const { diagnostics } = await inspectContent(profileInput, lesson);
  return { diagnostics };
}

export async function inspectContent(profileInput, lesson) {
  let profile;
  try {
    profile = await loadProjectProfile(profileInput);
  } catch (error) {
    if (error instanceof ProfileError) return { diagnostics: sortDiagnostics(error.diagnostics.map(fromExisting)) };
    throw error;
  }
  const discovered = await lessonPaths(profile, lesson);
  if (discovered.outside || discovered.paths.length === 0) {
    return { diagnostics: [diagnostic(discovered.outside ? 'CONTENT_ROOT_FORBIDDEN' : 'LESSON_NOT_FOUND', lesson, discovered.outside ? 'Lesson metadata is outside Profile content roots.' : 'No lesson metadata was found inside the project root.')] };
  }
  const diagnostics = discovered.tooMany ? [diagnostic('TOO_MANY_LESSONS', lesson, 'Validation is limited to 1000 lessons.')] : [];
  const lessons = [];
  const checkedReady = new Set();
  let selected;
  async function inspect(metadataPath) {
    const result = await validateLesson(profile, metadataPath);
    diagnostics.push(...result.diagnostics);
    if (!result.diagnostics.some(({ severity }) => severity === 'error') && result.lessons[0]?.metadata.status === 'content-ready') {
      checkedReady.add(result.lessons[0].metadata.id);
    }
    return result.lessons[0];
  }
  for (const metadataPath of discovered.paths) {
    const focused = metadataPath === discovered.selected;
    const entry = discovered.selected && !focused ? await readLessonIndex(metadataPath) : await inspect(metadataPath);
    if (focused) selected = entry;
    if (entry) lessons.push(entry);
  }
  const byId = new Map();
  for (const lesson of lessons) {
    const file = path.relative(profile.root, lesson.metadataPath).split(path.sep).join('/');
    if (byId.has(lesson.metadata.id)) diagnostics.push(diagnostic('LESSON_ID_DUPLICATE', file, `Duplicate lesson ID: ${lesson.metadata.id}`));
    byId.set(lesson.metadata.id, lesson);
  }
  const relevant = new Set();
  if (selected) {
    const pending = [selected.metadata.id];
    while (pending.length) {
      const id = pending.pop();
      if (relevant.has(id)) continue;
      relevant.add(id);
      const entry = byId.get(id);
      if (!entry) continue;
      pending.push(...entry.metadata.prerequisites);
      if (entry !== selected && entry.metadata.status === 'content-ready') await inspect(entry.metadataPath);
    }
  }
  const progress = await readProjectProgress(profile, lessons.map(({ metadata }) => metadata), checkedReady);
  const publishedIds = new Set(progress.published.map(({ id }) => id));
  const missingPrerequisites = new Set();
  for (const { metadata, metadataPath } of lessons) {
    if (discovered.selected && !relevant.has(metadata.id)) continue;
    for (const prerequisite of metadata.prerequisites) {
      if (!byId.has(prerequisite) && !publishedIds.has(prerequisite)) {
        missingPrerequisites.add(prerequisite);
        diagnostics.push(diagnostic('PREREQUISITE_MISSING', path.relative(profile.root, metadataPath).split(path.sep).join('/'), `Prerequisite does not exist in the selected content: ${prerequisite}`));
      }
    }
  }
  const progressDiagnostics = progress.diagnostics.filter((item) => {
    if (item.code !== 'PREREQUISITE_INCOMPLETE') return true;
    const [, id, , prerequisite] = item.path.split('/');
    return !missingPrerequisites.has(prerequisite) && (!discovered.selected || relevant.has(id));
  });
  return { diagnostics: sortDiagnostics([...diagnostics, ...progressDiagnostics.map(fromExisting)]), selected };
}
