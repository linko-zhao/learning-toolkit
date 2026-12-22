import { lstat, mkdtemp, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ldsFiles } from './lds.js';
import { sortDiagnostics, type Diagnostic } from './diagnostics.js';
import { convertMarkdown } from './markdown.js';
import { prepareResources } from './resources.js';
import { renderPage } from './shell.js';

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
  // A file destination cannot be an ancestor of an input. Reject existing directories
  // and final symlinks, then compare file identities through any parent aliases.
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
    const resources = await prepareResources(document.resources, file, destination);
    diagnostics.push(...resources.diagnostics);
    if (diagnostics.some(item => item.severity === 'error')) {
      return { exit: 1, diagnostics: sortDiagnostics(diagnostics) };
    }
    const html = renderPage(document);
    if (command === 'check') return { exit: 0, diagnostics: sortDiagnostics(diagnostics) };
    target = 'output';
    await verifyOutput(destination, new Set([input, ...resources.files, ...ldsFiles]));
    await commitPreview(destination, html);
    return { exit: 0, diagnostics: sortDiagnostics(diagnostics), output: destination };
  } catch (error) {
    diagnostics.push({ file, target, code: target.toUpperCase() + '_ERROR', severity: 'error',
      message: error instanceof Error ? error.message : String(error) });
    return { exit: 2, diagnostics: sortDiagnostics(diagnostics) };
  }
}
