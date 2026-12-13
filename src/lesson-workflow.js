import path from 'node:path';
import { constants } from 'node:fs';
import { access, cp, link, lstat, mkdir, mkdtemp, open, readFile, readdir, realpath, rename, rm, rmdir, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { promisify } from 'node:util';
import { canonicalize } from 'json-canonicalize';
import Ajv2020 from 'ajv/dist/2020.js';
import { exists, isFullCommit, sha256, safeRelative } from './package-tree.js';
import { resolveInside, realpathInside } from './paths.js';
import { diagnostic } from './diagnostics.js';
import { inspectInstalled, verifyInstalled } from './install.js';
import { decodeUtf8, parseJson } from './json.js';
import { loadProjectProfile, readProjectProgress } from './profile.js';
import { findExistingLesson, inspectContent } from './validate.js';
import { candidateDigest } from './review.js';

const exec = promisify(execFile);
const sandbox = '/usr/bin/sandbox-exec';
const hash = /^[0-9a-f]{64}$/;
const id = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;
const mib = 1024 ** 2;
const validateRecord = new Ajv2020().compile(JSON.parse(await readFile(new URL('../schemas/review.schema.json', import.meta.url))));
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
const same = (a, b) => canonicalize(a) === canonicalize(b);
const invalid = (items) => items.some(({ severity }) => severity === 'error');

class Blocked extends Error {
  constructor(code, message) {
    super(message);
    this.diagnostics = [diagnostic(code, '<workflow>', message)];
  }
}
function requireGate(condition, code, message) {
  if (!condition) throw new Blocked(code, message);
}

async function readRegular(file, limit = mib) {
  const handle = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const info = await handle.stat();
    requireGate(info.isFile() && info.nlink === 1 && info.size <= limit, 'WORKFLOW_UNSAFE_FILE', `Not a bounded regular file: ${file}`);
    return await handle.readFile();
  } finally {
    await handle.close();
  }
}

const readJson = async (file) => parseJson(decodeUtf8(await readRegular(file, 4 * mib)), file).value;

// Link is an atomic create-if-absent; concurrent owners cannot overwrite a decision.
async function record(file, data) {
  const temporary = await mkdtemp(path.join(path.dirname(file), '.record-'));
  try {
    const from = path.join(temporary, 'record');
    await writeFile(from, json(data), { mode: 0o600 });
    try { await link(from, file); }
    catch (error) {
      if (error.code !== 'EEXIST') throw error;
      throw new Blocked('WORKFLOW_CONFLICT', `Record already exists: ${file}`);
    }
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

async function newDirectory(directory) {
  try { await mkdir(directory, { mode: 0o700 }); }
  catch (error) {
    if (error.code !== 'EEXIST') throw error;
    throw new Blocked('WORKFLOW_CONFLICT', `Output is occupied: ${directory}`);
  }
}

async function copySnapshot(input, output) {
  await cp(input, output, { recursive: true, mode: constants.COPYFILE_FICLONE, filter: async (source) => {
    const info = await lstat(source);
    requireGate(info.isDirectory() || info.isFile(), 'WORKFLOW_UNSAFE_FILE', `Snapshot must not contain links or special files: ${source}`);
    return true;
  } });
}

// Strict grants apply to the worker and its descendants.
function strictLaunch(program, request, home, writable, network) {
  const grants = writable.concat(home);
  const run = path.dirname(path.dirname(home));
  const privacy = request.role === 'reviewer' ? `(deny file-read* (subpath ${JSON.stringify(run)})) ` +
    grants.concat(request.project).map((directory) => `(allow file-read* (subpath ${JSON.stringify(directory)}))`).join(' ') : '';
  const rules = `(version 1) (allow default) (deny file-write*) ${network ? '' : '(deny network*)'} ` +
    `${request.role === 'reviewer' ? '(deny mach-lookup)' : ''} ${privacy} ` +
    grants.map((directory) => `(allow file-write* (subpath ${JSON.stringify(directory)}))`).join(' ');
  const env = { HOME: home, CODEX_HOME: home, TMPDIR: home, PATH: `${path.dirname(process.execPath)}:/usr/bin:/bin`, LC_ALL: 'C' };
  return { command: sandbox, args: ['-p', rules, program], env };
}

async function worker(program, request, home, writable, plan, checkChanges) {
  await newDirectory(home);
  const standard = plan.mode === 'standard';
  const launch = standard ? { command: program, args: [], env: process.env } :
    strictLaunch(program, request, home, writable, request.role === 'author' && plan.author_network);
  if (standard) {
    request.invocation ??= randomUUID();
    request.session_receipt = path.join(home, 'session.json');
    request.permissions = plan.permissions[request.role];
  }
  const assertUnchanged = standard ? await checkChanges([...writable, request.session_receipt]) : null;
  const invocation = exec(launch.command, launch.args, {
    cwd: request.project, env: launch.env, timeout: 15 * 60_000, killSignal: 'SIGKILL', maxBuffer: mib
  });
  invocation.child.stdin.on('error', () => {}); // Include spawn/exit failure, not the broken stdin pipe.
  invocation.child.stdin.end(json(request));
  let log;
  let failed = false;
  try {
    log = await invocation;
  } catch (error) {
    failed = true;
    log = { code: error.code, signal: error.signal, stdout: error.stdout, stderr: error.stderr };
  }
  if (assertUnchanged) await assertUnchanged();
  await writeFile(`${home}.log`, json(log), { flag: 'wx', mode: 0o600 });
  requireGate(!failed, 'WORKFLOW_WORKER_FAILED', `${request.role} failed; see ${home}.log.`);
  if (!standard) return null;
  const receipt = await readJson(request.session_receipt).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    throw new Blocked('WORKFLOW_SESSION', `${request.role} did not record a fresh session.`);
  });
  const fields = ['context', 'model', 'tool_version', 'command', 'native_permissions', 'limitations'];
  requireGate(receipt?.invocation === request.invocation && fields.every((field) => text(receipt[field])) &&
    same(receipt.permissions, request.permissions), 'WORKFLOW_SESSION', `Invalid ${request.role} session receipt.`);
  return Object.fromEntries(['invocation', ...fields, 'permissions'].map((field) => [field, receipt[field]]));
}

async function projectHead(root) {
  const git = async (...args) => (await exec('git', ['--no-replace-objects', ...args], { cwd: root })).stdout.trim();
  try {
    requireGate(await realpath(await git('rev-parse', '--show-toplevel')) === root, 'WORKFLOW_PROJECT_REVISION',
      'Standard project must be the root of its Git checkout.');
    return await git('rev-parse', '--verify', 'HEAD^{commit}');
  } catch (error) {
    if (error instanceof Blocked) throw error;
    throw new Blocked('WORKFLOW_PROJECT_REVISION', 'Standard requires a Git checkout with a pinned HEAD.');
  }
}

function inputPath(name) {
  return safeRelative(name) && name !== 'learning-toolkit.lock.json' && !name.split('/').some((part) => part.startsWith('.'));
}

async function pinnedBytes(root, name, expected, code) {
  const file = path.join(root, name);
  const actual = await realpath(file).catch((error) => { if (error.code !== 'ENOENT') throw error; });
  requireGate(actual === file, code, `Missing input or linked path: ${name}`);
  const bytes = await readRegular(file, 20 * mib);
  requireGate(sha256(bytes) === expected, code, `Input differs from its pin: ${name}`);
  return bytes;
}

async function projectProjection(input, root, plan) {
  requireGate(await projectHead(input) === plan.project_commit, 'WORKFLOW_PROJECT_REVISION', 'Project HEAD differs from the operator pin.');
  await newDirectory(root);
  for (const [name, expected] of Object.entries(plan.inputs)) {
    const bytes = await pinnedBytes(input, name, expected, 'WORKFLOW_INPUT');
    const destination = path.join(root, name);
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, bytes, { flag: 'wx' });
  }
  // Use the pinned manifest to select installed files without reading unrelated files.
  const manifest = await readRegular(new URL('../release.json', import.meta.url));
  requireGate(sha256(manifest) === plan.package_manifest, 'WORKFLOW_PACKAGE',
    'Launch the workflow from the same pinned package as the project.');
  const { files, skills } = parseJson(decodeUtf8(manifest), 'release.json').value;
  const installedPaths = { '.learning-toolkit/release.json': plan.package_manifest };
  for (const [name, expected] of Object.entries(files)) {
    requireGate(safeRelative(name), 'WORKFLOW_PACKAGE', 'Invalid installed file path.');
    installedPaths[`.learning-toolkit/${name}`] = expected;
    if (skills.some((skill) => name.startsWith(`skills/${skill}/`))) installedPaths[`.agents/${name}`] = expected;
  }
  for (const [name, expected] of Object.entries(installedPaths)) {
    const bytes = await pinnedBytes(input, name, expected, 'WORKFLOW_PACKAGE');
    const destination = path.join(root, name);
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, bytes, { flag: 'wx' });
  }
  const lock = 'learning-toolkit.lock.json';
  const lockPath = path.join(input, lock);
  requireGate(await realpath(lockPath) === lockPath, 'WORKFLOW_PACKAGE', 'Invalid installation lock path.');
  await writeFile(path.join(root, lock), await readRegular(lockPath, 4 * mib), { flag: 'wx' });
}

async function protectedTree(root, writable) {
  const entries = new Map();
  async function visit(file) {
    if (writable.includes(file)) return;
    const info = await lstat(file);
    const details = [info.mode, info.ino, info.ctimeMs];
    entries.set(file, info.isDirectory() ? [info.mode, info.ino] : details);
    if (info.isDirectory()) {
      for (const name of await readdir(file)) await visit(path.join(file, name));
    } else {
      requireGate(info.isFile() && info.nlink === 1, 'WORKFLOW_MUTATION', `Unexpected protected entry: ${file}`);
    }
  }
  await visit(root);
  return Object.fromEntries(entries);
}

async function checkStandardProject({ input, plan, relative, protectedInputs, profile }) {
  requireGate(await projectHead(input) === plan.project_commit, 'WORKFLOW_PROJECT_REVISION', 'Project HEAD changed during the run.');
  requireGate(!await lstat(path.join(input, relative)).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  }), 'WORKFLOW_CONFLICT', `Target already exists in the project: ${relative}`);
  const { existing, unsafe } = await findExistingLesson({ ...profile, root: input }, plan.id);
  requireGate(!unsafe && !existing, 'WORKFLOW_CONFLICT',
    existing ? `Lesson ID already exists in the project: ${existing}` : 'Cannot safely scan project content roots for conflicts.');
  for (const [name, expected] of Object.entries(protectedInputs)) {
    await pinnedBytes(input, name, expected, 'WORKFLOW_MUTATION');
  }
}

async function engineering(root, checks) {
  for (const { path: name, sha256: expected } of checks) {
    const file = await realpathInside(root, name).catch((error) => { if (error.code !== 'ENOENT') throw error; });
    requireGate(file && sha256(await readRegular(file, 20 * mib)) === expected, 'WORKFLOW_ENGINEERING', `Missing or changed engineering evidence: ${name}`);
  }
}

async function authority(profile) {
  const files = new Set(['learning.yaml', ...Object.values(profile.documents), ...Object.values(profile.extensions), profile.progress.authority]);
  if (profile.progress.release_record) files.add(profile.progress.release_record);
  return Object.fromEntries(await Promise.all([...files].sort().map(async (file) => [file, sha256(await readRegular(path.join(profile.root, file), 20 * mib))])));
}

async function checkedLesson(profile, metadataFile) {
  const { diagnostics, selected } = await inspectContent(profile.root, metadataFile);
  if (invalid(diagnostics)) throw Object.assign(new Error('Lesson validation failed.'), { diagnostics });
  return selected;
}

const dimensions = ['objectives', 'continuity', 'mechanism', 'engineering', 'source-code', 'primary-sources',
  'diagrams', 'experiments', 'evidence', 'acceptance', 'project-contract'];
const text = (value) => typeof value === 'string' && Boolean(value.trim());

function reviewEvidence(report, invocation, outcome, session, scope) {
  const block = report.match(/^## Workflow evidence v1\r?\n```json\r?\n([\s\S]*?)\r?\n```\s*$/m);
  if (!block) return false;
  let evidence;
  try { evidence = parseJson(block[1], 'review.md').value; } catch { return false; }
  if (evidence?.invocation !== invocation || !text(evidence.context) || (session && session.context !== evidence.context) ||
      !Array.isArray(evidence.actually_run) || !evidence.actually_run.length || !evidence.actually_run.every(text) ||
      !Array.isArray(evidence.unverified) || !evidence.unverified.every(text) || !Array.isArray(evidence.findings)) return false;
  const found = new Set();
  let blocked = false;
  let required = false;
  for (const item of evidence.findings) {
    if (!item || !['pass', 'blocker', 'required', 'suggestion', 'unverified'].includes(item.outcome) ||
        !['criterion', 'evidence', 'location', 'severity', 'required_action'].every((key) => text(item[key]))) return false;
    if (['pass', 'required', 'blocker'].includes(item.outcome)) found.add(item.criterion);
    blocked ||= item.outcome === 'blocker';
    required ||= item.outcome === 'required';
  }
  return (blocked ? 'blocked' : required ? 'changes-required' : 'pass') === outcome &&
    (blocked || (scope === undefined ? dimensions.every((criterion) => found.has(criterion)) : found.has(scope))) && evidence;
}

async function readReviewedResult(run, expected) {
  requireGate(!await exists(path.join(run, 'failure.json')), 'WORKFLOW_NOT_REVIEWED', 'A failed run cannot be approved.');
  const resultBytes = await readRegular(path.join(run, 'result.json')).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    throw new Blocked('WORKFLOW_NOT_REVIEWED', 'No Reviewed result.');
  });
  requireGate(sha256(resultBytes) === expected, 'WORKFLOW_STALE', 'The Reviewed result SHA-256 no longer matches.');
  const result = parseJson(decodeUtf8(resultBytes), 'result.json').value;
  requireGate(result.status === 'reviewed' && safeRelative(result.candidate), 'WORKFLOW_NOT_REVIEWED', 'No Reviewed result.');
  return result;
}

async function inspectReviewed(run, expected) {
  const result = await readReviewedResult(run, expected);
  if (result.mode === 'host') {
    const bytes = await readRegular(path.join(run, 'run.json'), 4 * mib);
    requireGate(sha256(bytes) === result.run_sha256, 'WORKFLOW_STALE', 'Host preflight record changed.');
    const state = parseJson(decodeUtf8(bytes), 'run.json').value;
    const profile = await hostWorkspace(state, true);
    const { digest } = await hostDraft(state, profile);
    requireGate(same(digest, result.digest), 'WORKFLOW_STALE', 'Candidate changed after review.');
    const round = await readJson(path.join(run, `round-${result.revision}.json`));
    requireGate(state.plan.review_level !== 'basic' && state.plan.review_level === result.review_level &&
      state.course === result.project && state.plan.id === result.id && state.candidate === result.candidate &&
      result.reviews.length === 1 + (state.plan.extra_reviews?.length ?? 0) &&
      result.reviews.every(({ invocation, outcome }, index) => outcome === 'pass' && invocation === round.reviews[index]?.invocation) &&
      new Set([round.author, ...result.reviews.map(({ context }) => context)]).size === result.reviews.length + 1,
    'WORKFLOW_NOT_REVIEWED', 'Host result does not contain the required independent passing reviews.');
    for (const [index, accepted] of result.reviews.entries()) {
      const current = await hostReport(hostReviewPath(run, result.revision, index), accepted.invocation, digest, state.plan.extra_reviews?.[index - 1]);
      requireGate(same(current, accepted), 'WORKFLOW_STALE', 'Independent review changed after handoff.');
    }
    return { result };
  }
  const profile = await loadProjectProfile(path.join(run, 'project'));
  requireGate(same(await authority(profile), result.authority), 'WORKFLOW_STALE', 'Profile, rubric or progress changed after review.');
  const candidate = await realpathInside(profile.root, result.candidate);
  requireGate(candidate, 'WORKFLOW_STALE', 'Reviewed candidate is no longer inside the snapshot.');
  const lesson = await checkedLesson(profile, path.join(candidate, profile.content.metadata));
  const reviewSha = sha256(await readRegular(path.join(candidate, 'review.json')));
  requireGate(lesson.metadata.status === 'reviewed' && lesson.metadata.review === 'review.json' &&
    lesson.metadata.project === result.project && lesson.metadata.id === result.id &&
    same(candidateDigest(lesson), result.digest) && reviewSha === result.review_sha256,
  'WORKFLOW_STALE', 'Candidate or review changed after review.');
  await engineering(profile.root, result.engineering);
  if (result.mode === 'standard') {
    for (const [name, expected] of Object.entries(result.inputs)) {
      requireGate(inputPath(name), 'WORKFLOW_STALE', 'Invalid pinned input path.');
      await pinnedBytes(profile.root, name, expected, 'WORKFLOW_STALE');
    }
  }
  return { result, candidate, lesson };
}

async function importPrerequisites(profile, prerequisites, published) {
  const seen = new Map();
  const pending = new Set();
  async function visit(item) {
    requireGate(!pending.has(item.id), 'PREREQUISITE_CYCLE', `Cyclic Markdown approvals: ${item.id}`);
    if (published.has(item.id)) return;
    requireGate(item.run, 'PREREQUISITE_INCOMPLETE', `No approved Markdown prerequisite: ${item.id}`);
    const approval = await readJson(path.join(item.run, 'content-ready.json')).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
      throw new Blocked('PREREQUISITE_INCOMPLETE', `No Content Ready approval: ${item.id}`);
    });
    const { result, candidate, lesson } = await inspectReviewed(item.run, approval.result_sha256);
    requireGate(lesson, 'PREREQUISITE_INCOMPLETE', 'Host approvals are consumed in the host workflow, not imported into worker projections.');
    requireGate(approval.version === 1 && approval.status === 'content-ready' && text(approval.approver) &&
      approval.project === result.project && approval.id === result.id &&
      result.project === profile.project && result.id === item.id,
    'PREREQUISITE_INCOMPLETE', `Approval belongs to a different lesson: ${item.id}`);
    if (seen.has(item.id)) {
      requireGate(seen.get(item.id) === approval.result_sha256, 'WORKFLOW_CONFLICT', `Conflicting Markdown approvals: ${item.id}`);
      return;
    }
    seen.set(item.id, approval.result_sha256);
    pending.add(item.id);
    for (const prerequisite of result.prerequisites) await visit(prerequisite);
    pending.delete(item.id);
    await engineering(profile.root, result.engineering);
    const destination = path.join(profile.root, result.candidate);
    requireGate(profile.content.roots.includes(path.dirname(result.candidate)), 'WORKFLOW_CONFLICT', `Prerequisite has a different content root: ${item.id}`);
    await mkdir(path.dirname(destination), { recursive: true });
    await newDirectory(destination);
    await copySnapshot(candidate, destination);
    await writeFile(path.join(destination, profile.content.metadata), json({ ...lesson.metadata, status: 'content-ready' }));
    const copied = await checkedLesson(profile, path.join(destination, profile.content.metadata));
    requireGate(same(candidateDigest(copied), result.digest), 'WORKFLOW_STALE', `Prerequisite bytes differ: ${item.id}`);
  }
  for (const item of prerequisites) await visit(item);
}

function checkPlanInputs(plan) {
  requireGate(typeof plan.id === 'string' && id.test(plan.id) &&
    safeRelative(plan.content_root) && typeof plan.package_manifest === 'string' && hash.test(plan.package_manifest) &&
    (plan.max_revisions === undefined || (Number.isSafeInteger(plan.max_revisions) && plan.max_revisions >= 0)) &&
    Array.isArray(plan.prerequisites) && plan.prerequisites.every((item) => item && typeof item.id === 'string' && id.test(item.id) && item.id !== plan.id &&
      (item.run === undefined || (typeof item.run === 'string' && path.isAbsolute(item.run)))) &&
    new Set(plan.prerequisites.map((item) => item.id)).size === plan.prerequisites.length &&
    Array.isArray(plan.engineering) && plan.engineering.every((item) => item && safeRelative(item.path) && typeof item.sha256 === 'string' && hash.test(item.sha256)),
  'WORKFLOW_PLAN', 'Invalid operator plan; see spec/lesson-workflow-v1.md.');
}

function checkInputPins(plan, reviewerRequired = true) {
  const validPermissions = (permission) => permission?.accept_limitations === true &&
    (permission.inference === 'local' || (typeof permission.inference === 'string' &&
      /^https:\/\/[a-zA-Z0-9.-]+(?::[0-9]+)?$/.test(permission.inference))) &&
    ['denied', 'authorized'].includes(permission.external_access) &&
    (permission.external_access === 'denied' || text(permission.external_scope));
  requireGate(plan.author_network === undefined && isFullCommit(plan.project_commit) && plan.inputs &&
    Object.getPrototypeOf(plan.inputs) === Object.prototype && Object.hasOwn(plan.inputs, 'learning.yaml') &&
    Object.entries(plan.inputs).every(([name, digest]) => inputPath(name) && typeof digest === 'string' && hash.test(digest)) &&
    plan.engineering.every(({path: name, sha256: digest}) => plan.inputs[name] === digest) &&
    validPermissions(plan.permissions?.author) && (!reviewerRequired || validPermissions(plan.permissions?.reviewer)),
  'WORKFLOW_PLAN', 'Require project and input pins and explicit permissions for each active role.');
}

function checkPlan(plan, cliMode) {
  const mode = cliMode ?? plan?.mode ?? (plan?.version === 1 ? 'strict' : 'standard');
  requireGate(['strict', 'standard'].includes(mode) && (plan?.mode === undefined || plan.mode === mode) &&
    (plan?.version !== 1 || mode === 'strict'), 'WORKFLOW_PLAN',
  'Use a v2 plan for Standard; legacy v1 plans always use Strict. Explicit mode selections must agree.');
  requireGate([1, 2].includes(plan?.version) &&
    typeof plan.author === 'string' && path.isAbsolute(plan.author) && typeof plan.reviewer === 'string' && path.isAbsolute(plan.reviewer) &&
    (plan.author_network === undefined || typeof plan.author_network === 'boolean'),
  'WORKFLOW_PLAN', 'Invalid worker plan; see spec/lesson-workflow-v1.md.');
  checkPlanInputs(plan);
  if (mode === 'standard') {
    checkInputPins(plan);
  } else {
    requireGate(plan.permissions === undefined && plan.inputs === undefined && plan.project_commit === undefined, 'WORKFLOW_PLAN',
      'Standard input and permission fields cannot be used with Strict.');
  }
  return mode;
}

async function consumeDraft(incoming, destination, profile, expected, deliveryName) {
  requireGate((await lstat(incoming)).isDirectory(), 'WORKFLOW_UNSAFE_FILE', 'The Draft root is not a directory.');
  const metadata = await readJson(path.join(incoming, profile.content.metadata));
  requireGate(metadata?.id === expected.id && metadata.project === profile.project && metadata.status === 'draft' && !Object.hasOwn(metadata, 'review') &&
    Array.isArray(metadata.prerequisites) && same([...metadata.prerequisites].sort(), expected.prerequisites.map(({ id }) => id).sort()),
  'WORKFLOW_DRAFT', 'The author must deliver the requested Draft with exactly the approved knowledge prerequisites.');
  const files = new Set([profile.content.metadata, metadata.body, metadata.sources]);
  for (const resource of Array.isArray(metadata.resources) ? metadata.resources : []) {
    for (const field of ['path', 'result']) {
      const reference = resource?.[field];
      if (!safeRelative(reference)) continue;
      const delivered = [deliveryName, `${deliveryName}.staging`].find((prefix) => reference.startsWith(`${prefix}/`));
      if (delivered) resource[field] = path.posix.join(path.relative(profile.root, destination), reference.slice(delivered.length + 1));
      const local = path.relative(destination, path.resolve(profile.root, resource[field]));
      if (safeRelative(local)) files.add(local);
    }
  }
  await newDirectory(destination);
  let count = 0;
  async function copy(directory, base = '') {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const relative = path.posix.join(base, entry.name);
      const source = path.join(directory, entry.name);
      const target = path.join(destination, relative);
      requireGate(++count <= 1000 && safeRelative(relative), 'WORKFLOW_UNSAFE_FILE', `Invalid or excessive Draft files: ${relative}`);
      if (entry.isDirectory()) {
        await mkdir(target);
        await copy(source, relative);
      } else {
        requireGate(files.has(relative) && !/\.html?$/i.test(relative) && !entry.isSymbolicLink(),
          'WORKFLOW_UNSAFE_FILE', `Unexpected Draft file: ${relative}`);
        await writeFile(target, await readRegular(source, 20 * mib), { flag: 'wx' });
      }
    }
  }
  await copy(incoming);
  await writeFile(path.join(destination, profile.content.metadata), json(metadata));
}

async function run({ project, plan: planFile, output, mode: cliMode }) {
  const plan = await readJson(path.resolve(planFile));
  const mode = checkPlan(plan, cliMode);
  plan.mode = mode;
  const standard = mode === 'standard';
  if (!standard) {
    requireGate(process.platform === 'darwin' && await access(sandbox, constants.X_OK).then(() => true, () => false),
      'WORKFLOW_ISOLATION_UNAVAILABLE', 'Strict requires macOS sandbox-exec.');
  } else {
    requireGate(['linux', 'darwin'].includes(process.platform), 'WORKFLOW_PLATFORM', 'Standard supports macOS and Linux, including WSL.');
  }
  const input = await realpath(project);
  const parent = await realpath(path.dirname(path.resolve(output)));
  output = path.join(parent, path.basename(path.resolve(output)));
  requireGate(resolveInside(input, path.relative(input, output)) === null, 'WORKFLOW_PLAN', 'Output must be outside the input project.');
  const author = await realpath(plan.author);
  const reviewer = await realpath(plan.reviewer);
  const workers = { author_sha256: sha256(await readRegular(author, 256 * mib)), reviewer_sha256: sha256(await readRegular(reviewer, 256 * mib)) };
  await newDirectory(output);
  const outputIdentity = await lstat(output);
  try {
    const root = path.join(output, 'project');
    if (standard) await projectProjection(input, root, plan);
    else await copySnapshot(input, root);
    const manifestFile = path.join(root, '.learning-toolkit', 'release.json');
    const { diagnostics, installation } = await verifyInstalled({ project: root });
    if (invalid(diagnostics)) throw Object.assign(new Error('Fixed installation verification failed.'), { diagnostics });
    requireGate(sha256(await readRegular(manifestFile)) === plan.package_manifest,
      'WORKFLOW_PACKAGE', 'Installed manifest does not match the operator pin.');
    requireGate(sha256(await readRegular(new URL('../release.json', import.meta.url))) === plan.package_manifest,
      'WORKFLOW_PACKAGE', 'Launch the workflow from the same pinned package as the project.');
    const profile = await loadProjectProfile(root);
    requireGate(profile.generation.mode === 'markdown-only' && profile.content.roots.includes(plan.content_root), 'WORKFLOW_PLAN', 'Require a declared Markdown-only content root.');
    const authorityDigests = await authority(profile);
    const relative = path.posix.join(plan.content_root, plan.id);
    const isolation = standard ? 'trusted-worker-with-mutation-checks' : 'macos-sandbox-exec';
    let checkChanges;
    if (standard) {
      const protectedInputs = { ...plan.inputs, 'learning-toolkit.lock.json': sha256(await readRegular(path.join(root, 'learning-toolkit.lock.json'), 4 * mib)),
        '.learning-toolkit/release.json': plan.package_manifest };
      const originalProject = { input, plan, relative, protectedInputs, profile };
      requireGate(Object.entries(authorityDigests).every(([name, digest]) => plan.inputs[name] === digest),
        'WORKFLOW_INPUT', 'Every authority file must be pinned.');
      await checkStandardProject(originalProject);
      checkChanges = async (writable) => {
        const before = await protectedTree(output, writable);
        return async () => {
          requireGate(same(await protectedTree(output, writable), before), 'WORKFLOW_MUTATION',
            'Worker changed or replaced protected run state.');
          await checkStandardProject(originalProject);
        };
      };
    }
    const progress = await readProjectProgress(profile);
    requireGate(!progress.diagnostics.length, 'WORKFLOW_PROGRESS', JSON.stringify(progress.diagnostics));
    const published = new Set(progress.published.map(({ id }) => id));
    requireGate(!published.has(plan.id), 'WORKFLOW_PROGRESS', 'Target lesson is already published.');
    await engineering(root, plan.engineering);
    await importPrerequisites(profile, plan.prerequisites, published);
    await record(path.join(output, 'run.json'), { ...plan, ...workers, isolation, installation,
      project: profile.project, node: process.version, platform: process.platform, arch: process.arch });
    const candidate = path.join(root, relative);
    const metadataFile = path.join(candidate, profile.content.metadata);
    await mkdir(path.dirname(candidate), { recursive: true });
    requireGate(!await exists(candidate), 'WORKFLOW_CONFLICT', `Candidate already exists: ${relative}`);
    const max = plan.max_revisions ?? 2;
    const seen = new Set();
    let previous = null;
    const sessions = [];
    const contexts = new Set();
    for (let revision = 0; revision <= max; revision++) {
      const round = path.join(output, `round-${revision}`);
      await newDirectory(round);
      // The author can write the delivery and its staging path, not the content root.
      const incoming = `${candidate}.incoming-${revision}`;
      const draftStage = `${incoming}.staging`;
      requireGate(!await exists(draftStage), 'WORKFLOW_CONFLICT', `Draft staging already exists: ${draftStage}`);
      await newDirectory(incoming);
      const authorSession = await worker(author, { role: 'author', project: root, id: plan.id, target: candidate,
        output: incoming, revision, previous, prerequisites: plan.prerequisites.map(({ id }) => id) },
      path.join(round, 'author'), [incoming, draftStage], plan, checkChanges);
      if (standard) {
        requireGate(!contexts.has(authorSession.context), 'WORKFLOW_SESSION', 'Author reused a prior context.');
        contexts.add(authorSession.context);
      }
      requireGate(!await exists(draftStage), 'WORKFLOW_DRAFT', 'The author left an unpublished staging directory.');
      const delivered = path.join(round, 'author-output');
      await rename(incoming, delivered);
      await consumeDraft(delivered, candidate, profile, plan, path.relative(root, incoming));
      const lesson = await checkedLesson(profile, metadataFile);
      const digest = candidateDigest(lesson);
      const digestKey = canonicalize(digest);
      requireGate(!seen.has(digestKey), 'WORKFLOW_UNCHANGED', 'A revision must not reuse a previously reviewed candidate.');
      seen.add(digestKey);
      const reports = path.join(round, 'review-output');
      const invocation = randomUUID();
      await newDirectory(reports);
      const reviewerSession = await worker(reviewer, { role: 'reviewer', project: root, id: plan.id, candidate,
        output: reports, revision, digest, invocation }, path.join(round, 'reviewer'), [reports, `${reports}.staging`], plan, checkChanges);
      if (standard) {
        requireGate(!contexts.has(reviewerSession.context), 'WORKFLOW_SESSION', 'Reviewer reused an author or prior review context.');
        contexts.add(reviewerSession.context);
        sessions.push({ revision, author: authorSession, reviewer: reviewerSession });
      }
      requireGate((await lstat(reports)).isDirectory() && !await exists(`${reports}.staging`), 'WORKFLOW_REVIEW_INVALID',
        'Reviewer did not deliver a regular report directory.');
      const [reportBytes, reviewBytes] = await Promise.all(['review.md', 'review.json'].map((name) => readRegular(path.join(reports, name)))).catch((error) => {
        if (error.code !== 'ENOENT') throw error;
        throw new Blocked('WORKFLOW_REVIEW_INVALID', 'Independent review did not deliver both report files.');
      });
      const review = parseJson(decodeUtf8(reviewBytes), 'review.json').value;
      requireGate((await readdir(reports)).length === 2 && validateRecord(review) && review.report === 'review.md' && reportBytes.toString().trim() &&
        sha256(reportBytes) === review.report_sha256 && same(digest, review.candidate), 'WORKFLOW_REVIEW_INVALID', 'Review pair is missing evidence or does not bind this candidate.');
      requireGate(reviewEvidence(decodeUtf8(reportBytes), invocation, review.outcome, reviewerSession), 'WORKFLOW_REVIEW_INVALID',
        'Review evidence is incomplete, inconsistent or not bound to the fresh invocation.');
      await writeFile(path.join(round, 'review.md'), reportBytes, { flag: 'wx' });
      await writeFile(path.join(round, 'review.json'), reviewBytes, { flag: 'wx' });
      if (review.outcome === 'pass') {
        await writeFile(path.join(candidate, 'review.md'), reportBytes, { flag: 'wx' });
        await writeFile(path.join(candidate, 'review.json'), reviewBytes, { flag: 'wx' });
        await writeFile(metadataFile, json({ ...lesson.metadata, status: 'reviewed', review: 'review.json' }));
        const reviewedLesson = await checkedLesson(profile, metadataFile);
        requireGate(same(candidateDigest(reviewedLesson), digest), 'WORKFLOW_STALE', 'Candidate changed before the Reviewed result was recorded.');
        await engineering(root, plan.engineering);
        const result = { version: 1, status: 'reviewed', project: profile.project, id: plan.id, candidate: relative,
          digest, review_sha256: sha256(reviewBytes), engineering: plan.engineering, prerequisites: plan.prerequisites,
          authority: authorityDigests, revision, installation, mode, isolation,
          ...(standard ? { project_commit: plan.project_commit, inputs: plan.inputs, sessions } : {}) };
        await record(path.join(output, 'result.json'), result);
        return { diagnostics: [], result, result_sha256: sha256(json(result)) };
      }
      requireGate(review.outcome !== 'blocked', 'WORKFLOW_REVIEW_BLOCKED', 'Independent review blocked; human intervention required.');
      requireGate(revision < max, 'WORKFLOW_REVISIONS_EXHAUSTED', 'Revision bound reached; human intervention required.');
      const prior = path.join(round, 'candidate');
      await rename(candidate, prior);
      previous = { candidate: prior, review: path.join(round, 'review.md') };
    }
  } catch (error) {
    const current = await lstat(output).catch(() => null);
    if (current?.isDirectory() && current.dev === outputIdentity.dev && current.ino === outputIdentity.ino) {
      await record(path.join(output, 'failure.json'), {
        diagnostics: error.diagnostics ?? [diagnostic('WORKFLOW_FAILED', '<workflow>', error.message)]
      });
    }
    throw error;
  }
}

async function handle(callback) {
  try { return await callback(); }
  catch (error) {
    if (error.diagnostics) return { diagnostics: error.diagnostics };
    throw error;
  }
}

export function runLesson(options) {
  return handle(() => run(options));
}

export function approveLesson({ run, expect, approver }) {
  return handle(async () => {
    const root = await realpath(run);
    requireGate(hash.test(expect), 'WORKFLOW_PLAN', 'An exact Reviewed result SHA-256 is required.');
    const { result } = await inspectReviewed(root, expect);
    const approval = { version: 1, status: 'content-ready', project: result.project, id: result.id, approver, result_sha256: expect };
    await record(path.join(root, 'content-ready.json'), approval);
    return { diagnostics: [], approval };
  });
}

const hostReviewPath = (run, revision, index) => path.join(run, `round-${revision}-review-${index}`);

async function hostReport(directory, invocation, digest, scope) {
  const [report, bytes] = await (async () => {
    requireGate(await realpath(directory) === directory && (await lstat(directory)).isDirectory() &&
      (await readdir(directory)).length === 2 && !await exists(`${directory}.staging`),
    'WORKFLOW_REVIEW_INVALID', 'Review output must contain only the report pair.');
    return Promise.all(['review.md', 'review.json'].map((name) => readRegular(path.join(directory, name))));
  })().catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    throw new Blocked('WORKFLOW_REVIEW_INVALID', 'Independent review did not deliver both report files.');
  });
  const review = parseJson(decodeUtf8(bytes), 'review.json').value;
  requireGate(validateRecord(review) && review.report === 'review.md' && sha256(report) === review.report_sha256 &&
    same(digest, review.candidate), 'WORKFLOW_REVIEW_INVALID', 'Review pair does not bind this candidate.');
  const evidence = reviewEvidence(decodeUtf8(report), invocation, review.outcome, null, scope);
  requireGate(evidence && ['model', 'tool_version', 'native_permissions', 'limitations'].every((key) => text(evidence.provenance?.[key])),
    'WORKFLOW_REVIEW_INVALID', 'Review evidence or provenance is incomplete or not bound to this invocation.');
  return { invocation, context: evidence.context, outcome: review.outcome, sha256: sha256(bytes) };
}

async function hostPrerequisites(profile, plan, published) {
  const checked = new Map();
  const pending = new Set();
  async function visit({ id, run, owner_approval: owner }) {
    if (published.has(id)) return;
    requireGate((run || owner) && !pending.has(id), 'PREREQUISITE_INCOMPLETE', `Missing or cyclic owner approval for ${id}.`);
    const { existing } = await findExistingLesson(profile, id);
    requireGate(existing, 'PREREQUISITE_INCOMPLETE', `Place the approved ${id} source and primary review in the workspace first.`);
    const lesson = await checkedLesson(profile, path.join(profile.root, existing));
    requireGate(lesson.metadata.status === 'content-ready', 'PREREQUISITE_INCOMPLETE', `${id} is not Content Ready.`);
    const reviewSha = sha256(await readRegular(path.resolve(path.dirname(lesson.metadataPath), lesson.metadata.review)));
    if (owner) {
      requireGate(Object.hasOwn(plan.inputs, owner.path) && reviewSha === owner.review_sha256 &&
        lesson.metadata.prerequisites.every((id) => published.has(id)),
      'PREREQUISITE_INCOMPLETE', `Legacy ${id} needs its pinned owner decision, matching review and published predecessors.`);
      for (const { result } of lesson.metadata.resources) {
        if (result) requireGate(Object.hasOwn(plan.inputs, result), 'WORKFLOW_INPUT', `Pin legacy execution record: ${result}`);
      }
      return;
    }
    run = await realpath(run).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
      throw new Blocked('PREREQUISITE_INCOMPLETE', `Approval directory is missing for ${id}.`);
    });
    const approval = await readJson(path.join(run, 'content-ready.json')).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
      throw new Blocked('PREREQUISITE_INCOMPLETE', `No Content Ready approval for ${id}.`);
    });
    const result = await readReviewedResult(run, approval.result_sha256);
    requireGate(approval.version === 1 && approval.status === 'content-ready' && text(approval.approver) &&
      approval.id === id && result.id === id && approval.project === profile.project && result.project === profile.project,
    'PREREQUISITE_INCOMPLETE', `Approval does not belong to ${id}.`);
    if (checked.has(id)) {
      requireGate(checked.get(id) === approval.result_sha256, 'WORKFLOW_CONFLICT', `Conflicting approvals for ${id}.`);
      return;
    }
    let earlierPins = result.inputs;
    if (result.mode === 'host') {
      const bytes = await readRegular(path.join(run, 'run.json'), 4 * mib);
      requireGate(sha256(bytes) === result.run_sha256, 'WORKFLOW_STALE', `The preflight for approved ${id} changed.`);
      const { plan: prior } = parseJson(decodeUtf8(bytes), 'run.json').value;
      earlierPins = prior.inputs;
      for (const [index, accepted] of result.reviews.entries()) {
        const current = await hostReport(hostReviewPath(run, result.revision, index), accepted.invocation, result.digest, prior.extra_reviews?.[index - 1]);
        requireGate(same(current, accepted), 'WORKFLOW_STALE', `The independent reports for approved ${id} changed.`);
      }
    }
    pending.add(id);
    for (const prerequisite of result.prerequisites) await visit(prerequisite);
    pending.delete(id);
    requireGate(same(candidateDigest(lesson), result.digest) && reviewSha ===
      (result.mode === 'host' ? result.reviews[0].sha256 : result.review_sha256),
    'PREREQUISITE_INCOMPLETE', `The workspace source and primary review must match the approved ${id}.`);
    for (const { result: file } of lesson.metadata.resources) {
      if (!file) continue;
      const expected = earlierPins?.[file] ?? plan.inputs[file];
      requireGate(expected, 'WORKFLOW_INPUT', `Missing pin for approved execution record: ${file}`);
      await pinnedBytes(profile.root, file, expected, 'WORKFLOW_INPUT');
    }
    await engineering(profile.root, result.engineering);
    checked.set(id, approval.result_sha256);
  }
  for (const item of plan.prerequisites) await visit(item);
}

async function hostWorkspace({ project, plan, installation_lock: lock }, verify = false) {
  requireGate(await projectHead(project) === plan.project_commit, 'WORKFLOW_PROJECT_REVISION', 'Project HEAD differs from the operator pin.');
  for (const [name, expected] of Object.entries(plan.inputs)) await pinnedBytes(project, name, expected, 'WORKFLOW_INPUT');
  if (verify) {
    const { diagnostics } = await inspectInstalled({ project });
    if (invalid(diagnostics)) throw Object.assign(new Error('Fixed installation verification failed.'), { diagnostics });
  }
  await pinnedBytes(project, 'learning-toolkit.lock.json', lock, 'WORKFLOW_PACKAGE');
  await pinnedBytes(project, '.learning-toolkit/release.json', plan.package_manifest, 'WORKFLOW_PACKAGE');
  requireGate(sha256(await readRegular(new URL('../release.json', import.meta.url))) === plan.package_manifest,
    'WORKFLOW_PACKAGE', 'Run the checkpoints from the same pinned Toolkit installation.');
  const profile = await loadProjectProfile(project);
  requireGate(profile.generation.mode === 'markdown-only' && profile.content.roots.includes(plan.content_root),
    'WORKFLOW_PLAN', 'Require a declared Markdown-only content root.');
  requireGate(Object.entries(await authority(profile)).every(([name, digest]) => plan.inputs[name] === digest),
    'WORKFLOW_INPUT', 'Every authority file must be pinned.');
  const progress = await readProjectProgress(profile);
  requireGate(!progress.diagnostics.length, 'WORKFLOW_PROGRESS', JSON.stringify(progress.diagnostics));
  const published = new Set(progress.published.map(({ id }) => id));
  requireGate(!published.has(plan.id), 'WORKFLOW_PROGRESS', 'Target lesson is already published.');
  await hostPrerequisites(profile, plan, published);
  return profile;
}

async function hostDraft({ plan, candidate }, profile) {
  const directory = path.join(profile.root, candidate);
  requireGate(await realpath(directory).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  }) === directory, 'WORKFLOW_DRAFT', 'The expected Draft directory is missing or linked.');
  const inventory = await protectedTree(directory, []);
  const metadataFile = path.join(directory, profile.content.metadata);
  requireGate(Object.hasOwn(inventory, metadataFile) && (await lstat(metadataFile)).isFile(),
    'WORKFLOW_DRAFT', 'The expected Draft metadata is missing.');
  const lesson = await checkedLesson(profile, metadataFile);
  const { metadata } = lesson;
  requireGate(metadata.id === plan.id && metadata.status === 'draft' && !Object.hasOwn(metadata, 'review') &&
    same([...metadata.prerequisites].sort(), plan.prerequisites.map(({ id }) => id).sort()),
  'WORKFLOW_DRAFT', 'Require the requested Draft and exactly the approved knowledge prerequisites.');
  for (const resource of metadata.resources) {
    requireGate((resource.path.startsWith(`${candidate}/`) || Object.hasOwn(plan.inputs, resource.path)) &&
      (!resource.result || Object.hasOwn(plan.inputs, resource.result)),
    'WORKFLOW_INPUT', `Pin all workspace resources outside the Draft and all execution records: ${resource.id}`);
  }
  return { digest: candidateDigest(lesson), inventory };
}

async function startHost({ project, plan: planFile, output }) {
  const plan = await readJson(path.resolve(planFile));
  requireGate(plan?.version === 1 && plan.mode === undefined && plan.author === undefined && plan.reviewer === undefined,
    'WORKFLOW_PLAN', 'Use a host plan, not a worker plan.');
  checkPlanInputs(plan);
  plan.review_level ??= 'standard';
  plan.change ??= 'new';
  plan.max_revisions ??= 2;
  requireGate(['basic', 'standard', 'deep'].includes(plan.review_level) && ['new', 'editorial', 'substantive'].includes(plan.change) &&
    (plan.review_level !== 'basic' || plan.change === 'editorial') &&
    (plan.review_level === 'deep' ? Array.isArray(plan.extra_reviews) && plan.extra_reviews.length > 0 &&
      plan.extra_reviews.every(text) && new Set(plan.extra_reviews).size === plan.extra_reviews.length : plan.extra_reviews === undefined),
  'WORKFLOW_PLAN', 'Basic requires an existing editorial Draft; Deep requires distinct supplemental scopes.');
  requireGate(plan.prerequisites.every(({ run, owner_approval: owner }) => owner === undefined ||
    (!run && safeRelative(owner?.path) && text(owner.approver) && typeof owner.review_sha256 === 'string' && hash.test(owner.review_sha256))),
  'WORKFLOW_PLAN', 'A legacy owner approval requires a path pin, named approver and exact review record digest.');
  checkInputPins(plan, plan.review_level !== 'basic');
  project = await realpath(project);
  output = path.join(await realpath(path.dirname(path.resolve(output))), path.basename(path.resolve(output)));
  requireGate(resolveInside(project, path.relative(project, output)) === null, 'WORKFLOW_PLAN', 'Checkpoint output must be outside the project.');
  const state = { project, plan, candidate: path.posix.join(plan.content_root, plan.id),
    installation_lock: sha256(await readRegular(path.join(project, 'learning-toolkit.lock.json'), 4 * mib)) };
  const profile = await hostWorkspace(state, true);
  state.course = profile.project;
  const { existing, unsafe } = await findExistingLesson(profile, plan.id);
  const target = path.join(project, state.candidate);
  let ancestor = path.dirname(target);
  while (!await lstat(ancestor).catch((error) => { if (error.code !== 'ENOENT') throw error; })) ancestor = path.dirname(ancestor);
  requireGate(await realpath(ancestor) === ancestor, 'WORKFLOW_CONFLICT', 'Candidate content root must not traverse a link.');
  requireGate(!unsafe && (plan.change === 'new' ? !existing && !await lstat(target).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  }) : existing === path.join(state.candidate, profile.content.metadata)),
  'WORKFLOW_CONFLICT', 'Target is occupied or the existing Draft is not at the planned path.');
  if (plan.change !== 'new') state.baseline = (await hostDraft(state, profile)).digest;
  await newDirectory(output);
  await record(path.join(output, 'run.json'), state);
  return { diagnostics: [], candidate: target, review_level: plan.review_level };
}

async function advanceHost(run, authorContext) {
  run = await realpath(run);
  const gate = path.join(run, '.checkpoint');
  await newDirectory(gate);
  try {
    requireGate(!await exists(path.join(run, 'result.json')), 'WORKFLOW_CONFLICT', 'Run already completed.');
    const stateBytes = await readRegular(path.join(run, 'run.json'), 4 * mib);
    const state = parseJson(decodeUtf8(stateBytes), 'run.json').value;
    const runSha = sha256(stateBytes);
    requireGate(state.plan?.review_level, 'WORKFLOW_PLAN', 'Not a host checkpoint directory.');
    const { plan } = state;
    const profile = await hostWorkspace(state, true);
    const draft = await hostDraft(state, profile);
    const contexts = new Set();
    const seen = new Set(state.baseline ? [canonicalize(state.baseline)] : []);
    let revision = 0;
    for (;; revision++) {
      const file = path.join(run, `outcome-${revision}.json`);
      if (!await exists(file)) break;
      const previous = await readJson(file);
      requireGate(previous.run_sha256 === runSha, 'WORKFLOW_STALE', 'Host preflight record changed between rounds.');
      requireGate(previous.outcome !== 'blocked', 'WORKFLOW_REVIEW_BLOCKED', 'Independent review blocked; human intervention required.');
      contexts.add(previous.author);
      for (const review of previous.reviews) contexts.add(review.context);
      seen.add(canonicalize(previous.digest));
    }
    requireGate(revision <= plan.max_revisions, 'WORKFLOW_REVISIONS_EXHAUSTED', 'Revision bound reached; human intervention required.');
    const round = path.join(run, `round-${revision}.json`);
    const result = { mode: 'host', version: 1, project: state.course, id: plan.id, candidate: state.candidate,
      review_level: plan.review_level, run_sha256: runSha, digest: draft.digest, revision,
      prerequisites: plan.prerequisites, engineering: plan.engineering };
    const finish = async (status, reviews) => {
      const completed = { ...result, status, reviews };
      await record(path.join(run, 'result.json'), completed);
      return { diagnostics: [], result: completed, result_sha256: sha256(json(completed)) };
    };
    if (authorContext !== undefined) {
      requireGate(!contexts.has(authorContext), 'WORKFLOW_SESSION', 'Author context was already used in this run.');
      requireGate(!seen.has(canonicalize(draft.digest)), 'WORKFLOW_UNCHANGED', 'A revision needs a different candidate digest.');
      if (plan.review_level === 'basic') {
        requireGate(same({ ...draft.digest, body_sha256: state.baseline.body_sha256 }, state.baseline),
          'WORKFLOW_REVIEW_REQUIRED', 'Basic cannot change metadata, sources or resource bytes.');
        return await finish('draft', []);
      }
      const reviews = ['Combined teaching and project review', ...(plan.extra_reviews ?? [])].map((scope, index) => ({
        scope, invocation: randomUUID(), output: hostReviewPath(run, revision, index)
      }));
      await record(round, { ...draft, run_sha256: runSha, author: authorContext, reviews });
      return { diagnostics: [], revision, digest: draft.digest, reviews };
    }
    requireGate(await exists(round), 'WORKFLOW_REVIEW_INVALID', 'Bind a validated Draft before calling an independent reviewer.');
    const bound = await readJson(round);
    requireGate(bound.run_sha256 === runSha, 'WORKFLOW_STALE', 'Host preflight record changed after the review handoff.');
    const unchanged = (current) => same(current.digest, bound.digest) && same(current.inventory, bound.inventory);
    requireGate(unchanged(draft), 'WORKFLOW_MUTATION', 'Candidate changed after the review handoff.');
    contexts.add(bound.author);
    const reviews = [];
    for (const [index, request] of bound.reviews.entries()) {
      const review = await hostReport(hostReviewPath(run, revision, index), request.invocation, bound.digest, plan.extra_reviews?.[index - 1]);
      requireGate(!contexts.has(review.context), 'WORKFLOW_SESSION', 'Reviewer reused an author or prior review context.');
      contexts.add(review.context);
      reviews.push(review);
      if (review.outcome === 'blocked') break;
    }
    await hostWorkspace(state);
    requireGate(unchanged(await hostDraft(state, profile)), 'WORKFLOW_MUTATION', 'Candidate changed during review collection.');
    if (reviews.every(({ outcome }) => outcome === 'pass')) return await finish('reviewed', reviews);
    const outcome = reviews.some(({ outcome }) => outcome === 'blocked') ? 'blocked' : 'changes-required';
    const archive = path.join(run, `round-${revision}-candidate`);
    await newDirectory(archive);
    await copySnapshot(path.join(state.project, state.candidate), archive);
    requireGate(unchanged(await hostDraft(state, profile)), 'WORKFLOW_MUTATION', 'Candidate changed during archival.');
    await record(path.join(run, `outcome-${revision}.json`), {
      outcome, digest: bound.digest, author: bound.author, reviews, run_sha256: runSha
    });
    requireGate(outcome !== 'blocked', 'WORKFLOW_REVIEW_BLOCKED', 'Independent review blocked; human intervention required.');
    requireGate(revision < plan.max_revisions, 'WORKFLOW_REVISIONS_EXHAUSTED', 'Revision bound reached; human intervention required.');
    return { diagnostics: [], outcome, revision };
  } finally {
    await rmdir(gate);
  }
}

export function checkHostLesson(options) {
  return handle(() => options.run ? advanceHost(options.run, options['author-context']) : startHost(options));
}
