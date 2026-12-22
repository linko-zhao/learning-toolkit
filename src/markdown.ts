import { basename } from 'node:path';
import type { Element, ElementContent, Text } from 'hast';
import type { Code, Heading, Html, Image, ImageReference, Link, LinkReference, Root } from 'mdast';
import { toString } from 'mdast-util-to-string';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype, { defaultHandlers } from 'remark-rehype';
import { unified } from 'unified';
import { sortDiagnostics, type Diagnostic } from './diagnostics.js';
import { decodeLocalReference } from './paths.js';

const parser = unified().use(remarkParse).use(remarkGfm, { singleTilde: false }).freeze();

export function parseMarkdown(source: string): Root {
  return parser.parse(source);
}

type Location = { line: number; column: number };
type HeadingEntry = Location & { text: string; depth: Heading['depth']; id: string };
type Section = HeadingEntry & { path: string[]; endLine: number };
type Resource = Location & ReturnType<typeof decodeLocalReference> & {
  kind: 'link' | 'image';
  url: string;
  node: Element;
};

function location(node: Heading | Html) {
  // All source nodes here come directly from remark-parse.
  const { line, column } = node.position!.start;
  return { line, column };
}

function indexHeadings(root: Root, file: string) {
  const headings: HeadingEntry[] = [];
  const sections: Section[] = [];
  const open: Section[] = [];
  const used = new Set<string>();
  const end = root.position!.end;
  const lastLine = end.column === 1 ? end.line - 1 : end.line;

  for (const node of root.children) {
    if (node.type !== 'heading') continue;
    const text = toString(node).trim();
    const base = text.replace(/\p{Script=Latin}/gu, c => c.toLowerCase())
      .replace(/\s+/gu, '-').replace(/[^\p{L}\p{N}_-]/gu, '') || 'section';
    let id = base;
    for (let suffix = 1; used.has(id); suffix++) id = base + '-' + suffix;
    used.add(id);
    node.data = { hProperties: { id } };

    const heading = { ...location(node), text, id, depth: node.depth };
    headings.push(heading);
    while (open.length && open.at(-1)!.depth >= node.depth) {
      open.pop()!.endLine = heading.line - 1;
    }
    if (node.depth > 1) {
      const path = [...open.map(section => section.text), text];
      const section = { ...heading, path, endLine: lastLine };
      open.push(section);
      sections.push(section);
    }
  }
  return { headings, sections, title: headings.find(h => h.depth === 1)?.text || basename(file) };
}

/** Index only original destinations, before URI normalization can mask bad escapes. */
export function convertMarkdown(source: string, file: string) {
  const root = parseMarkdown(source);
  const index = indexHeadings(root, file);
  const diagnostics: Diagnostic[] = [];
  const resources: Resource[] = [];
  const codes: Code[] = [];

  function record(url: string | undefined, result: ElementContent | ElementContent[]) {
    if (url === undefined || Array.isArray(result) || result.type !== 'element') return result;
    const kind = result.tagName === 'img' ? 'image' : 'link';
    if (kind === 'link' && /^(?:https?:\/\/|mailto:)/i.test(url)) return result;
    const { line, column } = result.position!.start;
    const reject = (code: string, message: string) => {
      diagnostics.push({ file, line, column, severity: 'error', code, message });
      delete result.properties[kind === 'link' ? 'href' : 'src'];
    };
    try {
      const target = decodeLocalReference(url);
      if (kind === 'link' && url.startsWith('#')) return result;
      if (!target.pathname || target.pathname.startsWith('/') || /[\\:\0]/.test(target.pathname)) {
        reject('UNSAFE_URL', '请使用相对本地路径或允许的外部链接');
      } else {
        resources.push({ kind, url, ...target, line, column, node: result });
      }
    } catch {
      reject('INVALID_ENCODING', '请检查目标中的 UTF-8 百分号编码');
    }
    return result;
  }

  // Keep reference resolution in remark-rehype, including first-definition wins.
  const tree = parser().use(remarkRehype, {
    handlers: {
      link: (state, node: Link) => record(node.url, defaultHandlers.link(state, node)),
      image: (state, node: Image) => record(node.url, defaultHandlers.image(state, node)),
      linkReference(state, node: LinkReference) {
        const definition = state.definitionById.get(node.identifier.toUpperCase());
        return record(definition?.url, defaultHandlers.linkReference(state, node));
      },
      imageReference(state, node: ImageReference) {
        const definition = state.definitionById.get(node.identifier.toUpperCase());
        return record(definition?.url, defaultHandlers.imageReference(state, node));
      },
      html(state, node: Html) {
        diagnostics.push({ file, ...location(node), severity: 'warning', code: 'RAW_HTML',
          message: '原始 HTML 已按文本显示' });
        const text: Text = { type: 'text', value: node.value };
        state.patch(node, text);
        return text;
      },
      code(state, node: Code) {
        codes.push(node);
        const pre = defaultHandlers.code(state, node);
        // The default renderer appends an extra LF, which changes copied text.
        const code = pre.children[0];
        if (code?.type === 'element') code.children = [{ type: 'text', value: node.value }];
        return pre;
      },
    },
  }).runSync(root);

  resources.sort((a, b) => a.line - b.line || a.column - b.column);
  return { tree, ...index, resources, codes, diagnostics: sortDiagnostics(diagnostics) };
}
