import type { DirectoryOutput } from './directory.js';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { DOMParser, XMLSerializer } from '@xmldom/xmldom';
import type { Element, Root } from 'hast';
import type { Diagnostic } from './diagnostics.js';
import type { Diagram } from './mermaid-worker.js';

async function generate(sources: string[]): Promise<Diagram[]> {
  const cwd = await mkdtemp(join(tmpdir(), 'learning-mermaid-'));
  try {
    // Stop Puppeteer's upward search before it can execute a course's config.
    await writeFile(join(cwd, '.puppeteerrc.json'), '{}');
    await writeFile(join(cwd, 'sources.json'), JSON.stringify(sources));
    await promisify(execFile)(process.execPath, [fileURLToPath(new URL('./mermaid-worker.js', import.meta.url))], {
      cwd, env: { ...process.env, TMPDIR: cwd }, timeout: 60_000 + 30_000 * sources.length,
    });
    return JSON.parse(await readFile(join(cwd, 'results.json'), 'utf8'));
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 2) {
      const setup = process.env.PUPPETEER_EXECUTABLE_PATH
        ? '请确认 PUPPETEER_EXECUTABLE_PATH 指向兼容 Chromium 的绝对路径，或取消该变量以使用已准备的缓存。'
        : '请按 README 用随包的 puppeteer browsers install chrome-headless-shell 准备浏览器并沿用同一缓存，或将 PUPPETEER_EXECUTABLE_PATH 设为兼容 Chromium 的绝对路径。';
      throw new Error('Mermaid 无法启动浏览器。' + setup + '请检查执行权限、系统依赖和沙箱。');
    }
    throw new Error('Mermaid 渲染环境不可用。请检查临时目录、随包的 Mermaid CLI 和浏览器对本地文件的读取权限。');
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}

// Each image has its own SVG document. Also namespace internal references so
// repeated diagrams remain independent when inspected or enlarged.
function instance(svg: string, prefix: string) {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  // LDS can read the viewBox from data URLs, but relies on naturalWidth for
  // local files. Give both the same intrinsic width; the viewBox sets the ratio.
  const root = doc.documentElement!;
  const responsive = (size: string | null) => size === null || size.trim().endsWith('%');
  if (responsive(root.getAttribute('width')) && responsive(root.getAttribute('height'))) {
    const box = root.getAttribute('viewBox')?.trim().split(/\s*,\s*|\s+/);
    const number = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
    if (box?.length === 4 && box.every(n => number.test(n) && Number.isFinite(Number(n)))
      && Number(box[2]) > 0 && Number(box[3]) > 0) {
      root.setAttribute('width', box[2]!);
    }
  }
  const elements = [...doc.getElementsByTagName('*')];
  const ids = new Set(elements.map(e => e.getAttribute('id')).filter(Boolean));
  function urls(value: string) {
    return value.replace(/url\((['"]?)#([^'")]+)\1\)/g, (_, _quote, id: string) => {
      // 12.2.0 sequence CSS also emits url(#drop-shadow) for diagram-drop-shadow.
      const key = !ids.has(id) && ids.has('diagram-' + id) ? 'diagram-' + id : id;
      return 'url(#' + prefix + key + ')';
    });
  }
  for (const el of elements) {
    for (const attr of el.attributes) {
      let value = attr.value;
      if (attr.name === 'id') value = prefix + value;
      else if (attr.localName === 'href') value = '#' + prefix + value.slice(1);
      else if (/^aria-(labelledby|describedby)$/.test(attr.name)) value = value.replace(/\S+/g, id => prefix + id);
      else value = urls(value);
      if (attr.value !== value) el.setAttributeNS(attr.namespaceURI, attr.name, value);
    }
    if (el.localName === 'style') {
      el.textContent = urls(el.textContent ?? '').replace(/#diagram\b/g, '#' + prefix + 'diagram');
    }
  }
  return new XMLSerializer().serializeToString(doc);
}

function collect(tree: Root | Element, groups: Map<string, Element[]>) {
  for (const node of tree.children) {
    if (node.type !== 'element') continue;
    if (node.tagName !== 'pre') {
      collect(node, groups);
      continue;
    }
    const code = node.children[0];
    if (code?.type !== 'element' || code.tagName !== 'code') continue;
    const classes = code.properties.className;
    if (!Array.isArray(classes) || !classes.some(c => String(c).toLowerCase() === 'language-mermaid')) continue;
    const text = code.children[0];
    if (text?.type !== 'text') continue;
    const group = groups.get(text.value) ?? [];
    group.push(node);
    groups.set(text.value, group);
  }
}

export async function renderMermaid(tree: Root, file: string, render = generate, directory?: DirectoryOutput): Promise<Diagnostic[]> {
  const groups = new Map<string, Element[]>();
  collect(tree, groups);
  if (!groups.size) return [];
  const results = await render([...groups.keys()]);
  const diagnostics: Diagnostic[] = [];
  let index = 0;
  let count = 0;
  for (const nodes of groups.values()) {
    const diagram = results[index++]!;
    for (const pre of nodes) {
      if ('error' in diagram) {
        const { line, column } = pre.position!.start;
        const offset = /\bline\s+(\d+)/i.exec(diagram.error);
        const where = offset ? '（正文第 ' + (line + Number(offset[1])) + ' 行）' : '';
        diagnostics.push({ file, line, column, code: 'INVALID_MERMAID', severity: 'error',
          message: 'Mermaid 图示错误' + where + '：' + diagram.error });
        continue;
      }
      const svg = instance(diagram.svg, 'm' + ++count + '-');
      const src = directory
        ? directory.add('diagrams', 'diagram-' + count + '.svg', svg)
        : 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
      pre.tagName = 'p';
      pre.properties = {};
      pre.children = [{ type: 'element', tagName: 'img', properties: { src, alt: diagram.alt }, children: [] }];
    }
  }
  return diagnostics;
}
