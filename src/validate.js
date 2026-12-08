import path from 'node:path';
import { readFile, realpath, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { loadProjectProfile, ProfileError, readProjectProgress } from './profile.js';
import { parseJson, schemaPosition, JsonInputError } from './json.js';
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
    metadataText = await readFile(metadataPath, 'utf8');
    ({ value: metadata, tree: metadataTree } = parseJson(metadataText, relativeFile));
  } catch (error) {
    if (error instanceof JsonInputError) {
      diagnostics.push(diagnostic(error.code, relativeFile, error.message, error));
    } else {
      diagnostics.push(diagnostic('SOURCE_NOT_FOUND', relativeFile, 'Lesson metadata cannot be read.'));
    }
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
  const bodyText = await readFile(bodyPath, 'utf8');
  const markdown = await validateMarkdown({ root, metadata, metadataPath, bodyPath, bodyText, file: bodyFile });
  diagnostics.push(...markdown.diagnostics);
  const sourcesReference = path.relative(root, path.resolve(path.dirname(metadataPath), metadata.sources));
  let sourcesPath;
  let sources;
  let sourcesText;
  try {
    sourcesPath = await realpathInside(root, sourcesReference);
    if (!sourcesPath) throw new Error('outside');
    if ((await stat(sourcesPath)).size > 1024 * 1024) {
      diagnostics.push(diagnostic('SOURCES_TOO_LARGE', sourcesReference, 'Source list exceeds 1 MiB.'));
    } else {
      sourcesText = await readFile(sourcesPath, 'utf8');
      sources = parseJson(sourcesText, sourcesReference).value;
    }
    if (sources && sources.schema_version !== '1.0') {
      diagnostics.push(diagnostic('SOURCES_VERSION_UNSUPPORTED', sourcesReference, `Unsupported sources version: ${sources.schema_version}`));
    } else if (sources && !validateSources(sources)) {
      diagnostics.push(diagnostic('SOURCES_SCHEMA_INVALID', sourcesReference, 'Source list does not match Sources v1.'));
    }
  } catch (error) {
    diagnostics.push(diagnostic(error instanceof JsonInputError ? error.code : 'SOURCES_MISSING', sourcesReference, `Lesson sources are unavailable: ${metadata.sources}`));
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
  const lesson = { metadata, metadataPath, metadataText, metadataTree, bodyPath, bodyText, sourcesText, buffers, markdown };
  diagnostics.push(...await validateReview({ root, lesson, validate: validateReviewRecord }));
  return { diagnostics, lessons: [lesson] };
}

async function scanDirectory(directory, metadataName) {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name === metadataName)
    .map((entry) => path.join(entry.parentPath, entry.name));
}

async function lessonPaths(profile, input) {
  const resolved = await realpath(path.resolve(input));
  const relative = path.relative(profile.root, resolved);
  if (relative.startsWith(`..${path.sep}`) || relative === '..' || path.isAbsolute(relative)) return { outside: true, paths: [] };
  const info = await stat(resolved);
  if (info.isFile()) {
    const contentRoots = await Promise.all(profile.content.roots.map(async (root) => {
      try { return await realpath(path.join(profile.root, root)); } catch { return null; }
    }));
    const inside = contentRoots.some((root) => {
      if (!root) return false;
      const fromRoot = path.relative(root, resolved);
      return fromRoot === '' || (!fromRoot.startsWith(`..${path.sep}`) && fromRoot !== '..' && !path.isAbsolute(fromRoot));
    });
    if (!inside) return { outside: true, paths: [] };
    const paths = new Set();
    for (const root of contentRoots.filter(Boolean)) {
      for (const file of await scanDirectory(root, profile.content.metadata)) paths.add(file);
    }
    return { tooMany: paths.size > 1000, paths: [...paths].sort().slice(0, 1000) };
  }
  const paths = (await scanDirectory(resolved, profile.content.metadata)).sort();
  return { tooMany: paths.length > 1000, paths: paths.slice(0, 1000) };
}

export async function validate({ profile: profileInput, lesson }) {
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
  for (const metadataPath of discovered.paths) {
    const result = await validateLesson(profile, metadataPath);
    diagnostics.push(...result.diagnostics);
    lessons.push(...result.lessons);
  }
  const byId = new Map();
  for (const lesson of lessons) {
    const file = path.relative(profile.root, lesson.metadataPath).split(path.sep).join('/');
    if (byId.has(lesson.metadata.id)) diagnostics.push(diagnostic('LESSON_ID_DUPLICATE', file, `Duplicate lesson ID: ${lesson.metadata.id}`));
    byId.set(lesson.metadata.id, lesson);
  }
  const progress = await readProjectProgress(profile, lessons.map(({ metadata }) => metadata));
  const publishedIds = new Set(progress.published.map(({ id }) => id));
  const missingPrerequisites = new Set();
  for (const { metadata, metadataPath } of lessons) {
    for (const prerequisite of metadata.prerequisites) {
      if (!byId.has(prerequisite) && !publishedIds.has(prerequisite)) {
        missingPrerequisites.add(prerequisite);
        diagnostics.push(diagnostic('PREREQUISITE_MISSING', path.relative(profile.root, metadataPath).split(path.sep).join('/'), `Prerequisite does not exist in the selected content: ${prerequisite}`));
      }
    }
  }
  const progressDiagnostics = progress.diagnostics.filter((item) => !(item.code === 'PREREQUISITE_INCOMPLETE' && missingPrerequisites.has(item.path.split('/').at(-1))));
  return { diagnostics: sortDiagnostics([...diagnostics, ...progressDiagnostics.map(fromExisting)]) };
}
