import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isAlphaRelease, isFullCommit, sha256, tree, treeDigest, verifyPackageLayout } from '../src/package-tree.js';

const [release, commit, destination, ...extra] = process.argv.slice(2);
if (!isAlphaRelease(release) || !isFullCommit(commit) || !destination || extra.length) {
  console.error('Usage: node scripts/pack-markdown.mjs <0.1.0-alpha.N> <full commit SHA> <new output directory>');
  process.exit(2);
}

const repository = fileURLToPath(new URL('..', import.meta.url));
const output = path.resolve(destination);
const git = (args, options) => execFileSync('git', ['--no-replace-objects', ...args], { cwd: repository, encoding: 'utf8', ...options }).trim();
if (git(['cat-file', '-t', commit]) !== 'commit') throw new Error('Use the full object ID of a commit.');
const objects = git(['rev-parse', '--path-format=absolute', '--git-path', 'objects']);
const format = git(['rev-parse', '--show-object-format']);
await mkdir(output);
let scratch;
try {
  scratch = await mkdtemp(path.join(tmpdir(), 'learning-toolkit-pack-'));
  // A bare archive context keeps local info/attributes and replacement refs out of fixed inputs.
  git(['init', '--bare', '-q', '--template=', `--object-format=${format}`, scratch]);
  const archive = path.join(scratch, 'source.tar');
  git(['--git-dir', scratch, '-c', 'core.attributesFile=/dev/null', 'archive', '--format=tar', `--output=${archive}`, commit,
    'bin', 'src', 'schemas', 'skills', 'spec', 'package.json', 'package-lock.json'], {
    env: { ...process.env, GIT_ALTERNATE_OBJECT_DIRECTORIES: objects, GIT_ATTR_NOSYSTEM: '1' }
  });
  execFileSync('tar', ['-xf', archive], { cwd: output });
  execFileSync('npm', ['ci', '--omit=dev', '--ignore-scripts', '--no-bin-links', '--no-audit', '--no-fund', '--dry-run=false'], { cwd: output, stdio: ['ignore', 2, 2] });
  await rm(path.join(output, 'node_modules', '.package-lock.json'), { force: true });

  const files = await tree(output);
  const names = [...files.keys()].sort();
  const manifest = {
    manifest_version: '1.0',
    release,
    tag: `v${release}`,
    commit,
    source: `https://github.com/linko-zhao/learning-toolkit/tree/${commit}`,
    package_sha256: treeDigest(files),
    files: Object.fromEntries(names.map((name) => [name, sha256(files.get(name))])),
    skills: names.filter((name) => /^skills\/[^/]+\/SKILL\.md$/.test(name)).map((name) => name.split('/')[1]),
    licenses: names.filter((name) => /^node_modules\//.test(name) && /(?:^|\/)(?:licen[cs]e|copying|notice)(?:\.|$)/i.test(name)),
    compatibility: { node: '>=22', source: '1.0', profile: '1.0' }
  };
  verifyPackageLayout(manifest, files);
  const bytes = `${JSON.stringify(manifest, null, 2)}\n`;
  await writeFile(path.join(output, 'release.json'), bytes);
  console.log(JSON.stringify({ release, commit, package_sha256: manifest.package_sha256, manifest_sha256: sha256(bytes), output }));
} catch (error) {
  await rm(output, { recursive: true, force: true });
  throw error;
} finally {
  if (scratch) await rm(scratch, { recursive: true, force: true });
}
