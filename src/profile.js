import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { parseDocument, visit } from 'yaml';
import { realpathInside, resolveInside } from './paths.js';

export { readProjectProgress } from './progress.js';

const schemaPath = fileURLToPath(new URL('../schemas/project-profile.schema.json', import.meta.url));
const validateProfile = new Ajv2020({ allErrors: true, strict: true })
  .compile(JSON.parse(await readFile(schemaPath, 'utf8')));

export class ProfileError extends Error {
  constructor(diagnostics) {
    super(diagnostics.map(({ message }) => message).join('\n'));
    this.name = 'ProfileError';
    this.diagnostics = diagnostics;
  }
}

function diagnostic(code, location, message) {
  return { code, path: location, message };
}

export async function loadProjectProfile(projectRoot) {
  const root = await realpath(projectRoot);
  const location = path.join(root, 'learning.yaml');
  let text;
  try {
    const canonical = await realpathInside(root, 'learning.yaml');
    if (!canonical) {
      throw new ProfileError([diagnostic('PROFILE_PATH_OUTSIDE_ROOT', 'learning.yaml', 'Project profile escapes the project root')]);
    }
    text = await readFile(canonical, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    throw new ProfileError([diagnostic('PROFILE_NOT_FOUND', 'learning.yaml', 'Project profile is missing')]);
  }

  const document = parseDocument(text, {
    version: '1.2',
    schema: 'core',
    strict: true,
    uniqueKeys: true,
    maxAliasCount: 0,
    merge: false
  });
  const forbiddenFeatures = [];
  visit(document, {
    Alias() { forbiddenFeatures.push('alias'); },
    Map(_key, node) {
      for (const pair of node.items) {
        if (typeof pair.key?.value !== 'string' || pair.key.value === '<<') forbiddenFeatures.push('non-string or merge key');
      }
    },
    Node(_key, node) {
      if (node?.anchor) forbiddenFeatures.push('anchor');
      if (node?.tag) forbiddenFeatures.push('tag');
    }
  });
  if (document.errors.length || forbiddenFeatures.length) {
    const errors = document.errors.length
      ? document.errors.map((error) => diagnostic('PROFILE_YAML_INVALID', `learning.yaml:${error.linePos?.[0].line ?? 1}`, error.message))
      : [diagnostic('PROFILE_YAML_INVALID', 'learning.yaml', `Forbidden YAML feature: ${forbiddenFeatures[0]}`)];
    throw new ProfileError(errors);
  }

  let profile;
  try {
    profile = document.toJS({ maxAliasCount: 0 });
  } catch (error) {
    throw new ProfileError([diagnostic('PROFILE_YAML_INVALID', 'learning.yaml', error.message)]);
  }
  const references = [
    ...Object.values(profile?.documents ?? {}),
    profile?.progress?.authority,
    profile?.progress?.release_record,
    ...Object.values(profile?.extensions ?? {})
  ].filter((value) => typeof value === 'string');
  for (const reference of references) {
    if (!resolveInside(root, reference)) {
      throw new ProfileError([diagnostic('PROFILE_PATH_OUTSIDE_ROOT', reference, 'Profile reference escapes the project root')]);
    }
  }
  if (!validateProfile(profile)) {
    const unsupported = profile?.profile_version !== 1;
    throw new ProfileError(validateProfile.errors.map((error) => diagnostic(
      unsupported ? 'PROFILE_VERSION_UNSUPPORTED' : 'PROFILE_SCHEMA_INVALID',
      `learning.yaml${error.instancePath || '/'}`,
      error.message
    )));
  }

  if (!['mbi-published-lessons', 'mar-status-manifest'].includes(profile.progress.adapter)) {
    throw new ProfileError([diagnostic(
      'PROGRESS_ADAPTER_UNKNOWN',
      'progress.adapter',
      `Unsupported progress adapter: ${profile.progress.adapter}`
    )]);
  }

  if (profile.progress.adapter === 'mar-status-manifest' && !profile.progress.release_record) {
    throw new ProfileError([diagnostic('PROFILE_CONFIG_CONFLICT', 'progress.release_record', 'MAR progress requires STATUS and a release record')]);
  }

  for (const [name, reference] of Object.entries(profile.documents)) {
    let resolved;
    try {
      resolved = await realpathInside(root, reference);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      throw new ProfileError([diagnostic(
        'DOCUMENT_MISSING',
        reference,
        `Referenced project document is missing: ${name}`
      )]);
    }
    if (!resolved) {
      throw new ProfileError([diagnostic('PROFILE_PATH_OUTSIDE_ROOT', reference, 'Profile reference escapes the project root')]);
    }
  }

  for (const [kind, , reference] of [
    ...Object.entries(profile.extensions).map((entry) => ['extension', ...entry]),
    ['authority', 'progress', profile.progress.authority],
    ['authority', 'progress', profile.progress.release_record]
  ].filter(([, , reference]) => reference)) {
    let resolved;
    try {
      resolved = await realpathInside(root, reference);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    if (!resolved) {
      const outside = resolveInside(root, reference);
      const code = outside
        ? (kind === 'extension' ? 'EXTENSION_SCHEMA_MISSING' : 'PROGRESS_AUTHORITY_MISSING')
        : 'PROFILE_PATH_OUTSIDE_ROOT';
      throw new ProfileError([diagnostic(code, reference, `Referenced ${kind} file is unavailable`)]);
    }
  }

  const lessonSpec = await readFile(path.join(root, profile.documents.lesson_spec), 'utf8');
  for (const type of profile.content.lesson_types) {
    const escaped = type.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, 'u').test(lessonSpec)) {
      throw new ProfileError([diagnostic('PROFILE_LESSON_TYPE_CONFLICT', `content.lesson_types/${type}`, `Lesson type ${type} is absent from ${profile.documents.lesson_spec}`)]);
    }
  }

  return { root, ...profile };
}
