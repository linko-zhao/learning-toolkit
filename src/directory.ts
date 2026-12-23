import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readdir, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const groups = ['images', 'diagrams', 'files', 'styles', 'scripts'] as const;
type Group = typeof groups[number];
const marker = '.learning-toolkit.json';

function digest(bytes: Buffer) {
  return createHash('sha256').update(bytes).digest('hex');
}

function manifest(hashes: Map<string, string>) {
  const files = Object.fromEntries([...hashes].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
  return Buffer.from(JSON.stringify({ format: 'learning-toolkit/directory-v1', files }, null, 2) + '\n');
}

// Construct the inventory from disk. Never follow paths supplied by an old manifest.
async function verifyInventory(output: string) {
  const invalid = new Error('输出目录并非完整的 Toolkit 产物，拒绝替换');
  const hashes = new Map<string, string>();
  let previous: Buffer | undefined;
  async function visit(dir: string) {
    const entries = await readdir(path.join(output, dir));
    if (!entries.length || (!dir && !entries.includes(marker))) throw invalid;
    for (const entry of entries) {
      const name = path.posix.join(dir, entry.normalize('NFC'));
      const actual = path.join(output, dir, entry);
      const info = await lstat(actual);
      if (info.isDirectory() && (name === 'assets' || groups.some(g => name === 'assets/' + g))) {
        await visit(name);
      } else if (info.isFile() && info.nlink === 1 && name === marker) {
        previous = await readFile(actual);
      } else if (info.isFile() && info.nlink === 1 &&
                 (name === 'index.html' || groups.some(g => dir === 'assets/' + g))) {
        if (hashes.has(name)) throw invalid;
        hashes.set(name, digest(await readFile(actual)));
      } else throw invalid;
    }
  }
  await visit('');
  if (!hashes.has('index.html') || !previous?.equals(manifest(hashes))) throw invalid;
}

function contains(directory: string, file: string) {
  const relative = path.relative(directory, file);
  return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
}

async function verifyOutput(output: string, protectedFiles: Set<string>) {
  const info = await lstat(output).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error;
    return undefined;
  });
  if (!info) return false;
  if (!info.isDirectory()) throw new Error('输出必须是目录，不能是文件或符号链接');
  const target = await realpath(output);
  if (contains(target, await realpath('.'))) throw new Error('输出目录不能包含当前工作目录');
  for (const file of protectedFiles) {
    if (contains(output, file) || contains(target, await realpath(file))) {
      throw new Error('输出目录与输入、配置或本地资源重叠');
    }
  }
  if ((await readdir(output)).length) await verifyInventory(output);
  return true;
}

// Keep URLs portable when the directory moves to a case-insensitive filesystem.
function portableName(original: string) {
  let name = path.basename(original).normalize('NFC')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/[. ]+$/, '') || 'asset';
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name)) name = '_' + name;
  if (Buffer.byteLength(name) > 210) {
    name = [...name].slice(0, 42).join('') + [...path.extname(name)].slice(0, 12).join('');
  }
  return name;
}

export class DirectoryOutput {
  private readonly files = new Map<string, Buffer>();
  private readonly hashes = new Map<string, string>();
  private readonly names = new Map<string, string>();

  add(group: Group, original: string, data: string | Buffer, sha256?: string) {
    const bytes = typeof data === 'string' ? Buffer.from(data) : data;
    const hash = sha256 ?? digest(bytes);
    const name = portableName(original);
    const { name: stem, ext } = path.parse(name);
    let candidate = name;
    for (let i = 0; ; i++) {
      const relative = 'assets/' + group + '/' + candidate;
      const key = relative.toUpperCase();
      const existing = this.names.get(key);
      if (!existing) {
        this.names.set(key, relative);
        this.files.set(relative, bytes);
        this.hashes.set(relative, hash);
      }
      if (!existing || this.hashes.get(existing) === hash) {
        return 'assets/' + group + '/' + encodeURIComponent(existing ? path.basename(existing) : candidate);
      }
      candidate = stem + '-' + hash.slice(0, 10) + (i ? '-' + i : '') + ext;
    }
  }

  finish(html: string) {
    const index = Buffer.from(html);
    this.files.set('index.html', index);
    this.hashes.set('index.html', digest(index));
    this.files.set(marker, manifest(this.hashes));
    let bytes = 0;
    for (const file of this.files.values()) bytes += file.length;
    return bytes;
  }

  async commit(output: string, protectedFiles: Set<string>) {
    const replace = await verifyOutput(output, protectedFiles);
    const temp = await mkdtemp(path.join(path.dirname(output), '.toolkit-'));
    const staged = path.join(temp, 'new');
    const backup = path.join(temp, 'old');
    let preserveBackup = false;
    try {
      for (const [name, data] of this.files) {
        const target = path.join(staged, name);
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, data, { flag: 'wx' });
      }
      if (replace) await rename(output, backup);
      try {
        await rename(staged, output);
      } catch (error) {
        if (replace) {
          try {
            await rename(backup, output);
          } catch {
            preserveBackup = true;
            throw new Error('目录切换和回退均失败，旧产物保留在 ' + backup);
          }
        }
        throw error;
      }
    } finally {
      await rm(preserveBackup ? staged : temp, { recursive: true, force: true });
    }
  }
}
