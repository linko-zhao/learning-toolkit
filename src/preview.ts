import { lstat, mkdtemp, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { toHtml } from 'hast-util-to-html';
import { sortDiagnostics, type Diagnostic } from './diagnostics.js';
import { convertMarkdown } from './markdown.js';
import { resolveResource } from './paths.js';

export interface Options {
  command: 'build' | 'check';
  file: string;
  output?: string;
}

export interface Result {
  exit: 0 | 1 | 2;
  diagnostics: Diagnostic[];
  output?: string;
}

async function verifyOutput(output: string, protectedFiles: Set<string>) {
  const target = await lstat(output, { bigint: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error;
    return undefined;
  });
  if (!target) return;
  if (!target.isFile()) throw new Error('输出必须是普通文件，不能是目录或符号链接');
  for (const file of protectedFiles) {
    const source = await stat(file, { bigint: true });
    if (target.dev === source.dev && target.ino === source.ino) {
      throw new Error('输出与输入或本地资源重叠');
    }
  }
}

async function commitPreview(output: string, html: string) {
  const temp = await mkdtemp(path.join(path.dirname(output), '.toolkit-'));
  try {
    const staged = path.join(temp, 'preview.html');
    await writeFile(staged, html);
    await rename(staged, output);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

// T04A keeps local references live. T06 will consume the same nodes before serialization.
function previewUrl(directory: string, filename: string, fragment: string | undefined) {
  const relative = path.relative(directory, filename);
  const url = path.isAbsolute(relative) ? pathToFileURL(filename).href :
    relative.split(path.sep).map(encodeURIComponent).join('/');
  return fragment === undefined ? url : url + '#' + encodeURIComponent(fragment);
}

export async function preview({ command, file, output }: Options): Promise<Result> {
  const input = path.resolve(file);
  const destination = path.resolve(output ?? path.join(path.dirname(input), path.parse(input).name + '.html'));
  const diagnostics: Diagnostic[] = [];
  let target = 'input';
  try {
    if (!(await stat(input)).isFile()) throw new Error('输入必须是普通文件');
    const source = new TextDecoder('utf-8', { fatal: true }).decode(await readFile(input));
    target = 'conversion';
    const document = convertMarkdown(source, file);
    diagnostics.push(...document.diagnostics);
    const protectedFiles = new Set([input]);
    // Resolve the actual directory so a symlinked output parent also works via file://.
    const directory = await realpath(path.dirname(destination)).catch(() => path.dirname(destination));
    for (const { pathname, fragment, node, kind, line, column } of document.resources) {
      try {
        const filename = await resolveResource(pathname, input);
        protectedFiles.add(filename);
        node.properties[kind === 'image' ? 'src' : 'href'] = previewUrl(directory, filename, fragment);
      } catch {
        diagnostics.push({ file, line, column, code: 'INVALID_RESOURCE', severity: 'error',
          message: '本地资源不存在、越界或路径无效：' + pathname });
      }
    }
    if (diagnostics.some(item => item.severity === 'error')) {
      return { exit: 1, diagnostics: sortDiagnostics(diagnostics) };
    }
    const title = toHtml({ type: 'text', value: document.title });
    const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>${title}</title></head><body>${toHtml(document.tree)}</body></html>\n`;
    if (command === 'check') return { exit: 0, diagnostics: sortDiagnostics(diagnostics) };
    target = 'output';
    await verifyOutput(destination, protectedFiles);
    await commitPreview(destination, html);
    return { exit: 0, diagnostics: sortDiagnostics(diagnostics), output: destination };
  } catch (error) {
    diagnostics.push({ file, target, code: target.toUpperCase() + '_ERROR', severity: 'error',
      message: error instanceof Error ? error.message : String(error) });
    return { exit: 2, diagnostics: sortDiagnostics(diagnostics) };
  }
}
