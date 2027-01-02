import { DirectoryOutput } from './directory.js';
import { applyBindings, type SectionNavigation } from './bindings.js';
import { prepareWorkbenches } from './workbench.js';
import { renderMermaid } from './mermaid.js';
import { highlightCode } from './highlight.js';
import { lstat, mkdtemp, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ldsFiles } from './lds.js';
import { noticeFile } from './notice.js';
import { sortDiagnostics, type Diagnostic } from './diagnostics.js';
import { convertMarkdown } from './markdown.js';
import { prepareResources } from './resources.js';
import { renderPage } from './shell.js';

export interface Options {
  command: 'build' | 'check';
  file: string;
  mode?: 'single' | 'directory';
  render?: string;
  resourceRoot?: string;
  output?: string;
}

export interface Result {
  bytes?: number;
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

export async function preview({ command, file, output, resourceRoot, mode, render }: Options): Promise<Result> {
  const input = path.resolve(file);
  const destination = path.resolve(output ?? path.join(path.dirname(input), path.parse(input).name + '.html'));
  const diagnostics: Diagnostic[] = [];
  let target = 'input';
  try {
    if (!(await stat(input)).isFile()) throw new Error('输入必须是普通文件');
    if (resourceRoot) {
      target = 'resource-root';
      if (!(await stat(resourceRoot)).isDirectory()) throw new Error('资源根必须是目录');
    }
    target = 'input';
    const source = new TextDecoder('utf-8', { fatal: true }).decode(await readFile(input));
    target = 'conversion';
    const document = convertMarkdown(source, file);
    diagnostics.push(...document.diagnostics);
    const directory = mode === 'directory' ? new DirectoryOutput() : undefined;
    const resources = await prepareResources(document.resources, file, resourceRoot, directory);
    diagnostics.push(...resources.diagnostics);
    diagnostics.push(...await renderMermaid(document.tree, file, undefined, directory));
    let workbench = '';
    let sectionNavigation: SectionNavigation | undefined;
    if (render) {
      const bindings = await applyBindings(document, file, render, resources, resourceRoot);
      diagnostics.push(...bindings.diagnostics);
      sectionNavigation = bindings.sectionNavigation;
      const runtime = await prepareWorkbenches(bindings.workbenches, resources.load);
      diagnostics.push(...runtime.diagnostics);
      workbench = runtime.js;
    }
    if (diagnostics.some(item => item.severity === 'error')) {
      return { exit: 1, diagnostics: sortDiagnostics(diagnostics) };
    }
    await highlightCode(document.tree);
    const html = renderPage(document, directory, !!render, workbench, sectionNavigation);
    const bytes = directory?.finish(html) ?? Buffer.byteLength(html);
    if (bytes > 10 * 1024 * 1024) {
      diagnostics.push({ file, target: 'output', code: directory ? 'LARGE_DIRECTORY' : 'LARGE_HTML', severity: 'warning',
        message: (directory ? '目录' : '单页') + '超过 10 MiB，请检查图片和附件大小' });
    }
    if (command === 'check') return { exit: 0, bytes, diagnostics: sortDiagnostics(diagnostics) };
    target = 'output';
    const inputs = new Set([input, ...resources.files, ...ldsFiles, noticeFile]);
    if (render) inputs.add(path.resolve(render));
    if (directory) {
      for (const alias of resources.aliases) inputs.add(alias);
      await directory.commit(destination, inputs);
    } else {
      await verifyOutput(destination, inputs);
      await commitPreview(destination, html);
    }
    return { exit: 0, bytes, diagnostics: sortDiagnostics(diagnostics), output: destination };
  } catch (error) {
    diagnostics.push({ file, target, code: target.toUpperCase() + '_ERROR', severity: 'error',
      message: error instanceof Error ? error.message : String(error) });
    return { exit: 2, diagnostics: sortDiagnostics(diagnostics) };
  }
}
