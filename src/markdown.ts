import { basename } from 'node:path';
import type { Element, ElementContent, Text } from 'hast';
import type { Code, Heading, Html, Image, ImageReference, Link, LinkReference, Root } from 'mdast';
import { toString } from 'mdast-util-to-string';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype, { defaultHandlers } from 'remark-rehype';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { isMap, parseDocument } from 'yaml';
import { sortDiagnostics, type Diagnostic } from './diagnostics.js';
import { decodeLocalReference } from './paths.js';

const parser = unified().use(remarkParse).use(remarkGfm, { singleTilde: false }).freeze();

// Mask complete YAML mappings without moving any Markdown source offsets.
function maskMetadata(source: string, onMalformed?: () => void): string {
  const opener = /^---(?:\r\n?|\n)/.exec(source);
  if (!opener) return source;
  const rest = source.slice(opener[0].length);
  const closer = /^---$/m.exec(rest);
  if (closer) {
    const metadata = rest.slice(0, closer.index);
    const yaml = parseDocument(metadata, { logLevel: 'silent' });
    // A heading is also a YAML comment. Leave ambiguous documents intact.
    const hasHeading = /^#{1,6}(?:[ \t]|$)/m.test(metadata);
    if (!hasHeading && !yaml.errors.length && !yaml.warnings.length && isMap(yaml.contents) && yaml.contents.items.length) {
      const end = opener[0].length + closer.index + closer[0].length;
      return source.slice(0, end).replace(/[^\r\n]/g, ' ') + source.slice(end);
    }
  }
  if (/^[^\r\n:]+:(?:\s|$)/.test(rest)) onMalformed?.();
  return source;
}

export function parseMarkdown(source: string, onMalformed?: () => void): Root {
  return parser.parse(maskMetadata(source, onMalformed));
}

const labels = new Map([
  ['NOTE', '提示'], ['TIP', '技巧'], ['IMPORTANT', '重要'],
  ['WARNING', '警告'], ['CAUTION', '注意'],
]);

// Distinct namespaces avoid heading collisions and ambiguity between a repeated
// reference to [^a] and the first reference to [^a-2].
function numberFootnotes(root: Root) {
  const numbers = new Map<string, string>();
  visit(root, node => {
    if (node.type !== 'footnoteDefinition' && node.type !== 'footnoteReference') return;
    const id = node.identifier.toUpperCase();
    if (!numbers.has(id)) numbers.set(id, String(numbers.size + 1));
    node.identifier = numbers.get(id)!;
  });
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

function indexHeadings(root: Root, file: string, diagnostics: Diagnostic[]) {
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
    if (node.depth === 1 && headings.some(previous => previous.depth === 1)) {
      diagnostics.push({ file, ...location(node), severity: 'warning', code: 'EXTRA_H1',
        message: '保留额外的一级标题，页面标题仍使用首个一级标题' });
    }
    if (node.depth > (headings.at(-1)?.depth ?? 1) + 1) {
      diagnostics.push({ file, ...location(node), severity: 'warning', code: 'SKIPPED_HEADING',
        message: '标题层级跳跃，已保留原层级' });
    }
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
  const diagnostics: Diagnostic[] = [];
  const root = parseMarkdown(source, () => diagnostics.push({
    file, line: 1, column: 1, severity: 'warning', code: 'INVALID_METADATA',
    message: '开头的元数据映射不完整或无效，已按 Markdown 保留',
  }));
  const index = indexHeadings(root, file, diagnostics);
  const ids = new Set(index.headings.map(h => h.id));
  numberFootnotes(root);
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
      if (kind === 'link' && url.startsWith('#')) {
        if (!ids.has(target.fragment!)) reject('MISSING_FRAGMENT', '找不到页内标题：' + target.fragment);
        return result;
      }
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
    clobberPrefix: 'toolkit:',
    footnoteLabel: '脚注',
    footnoteLabelTagName: 'p',
    footnoteBackLabel: (index, occurrence) => `返回脚注 ${index + 1} 的第 ${occurrence} 处引用`,
    handlers: {
      blockquote(state, node) {
        const paragraph = node.children[0];
        const first = paragraph?.type === 'paragraph' && paragraph.children[0];
        if (!first || first.type !== 'text') return defaultHandlers.blockquote(state, node);
        const match = /^\[!([A-Z]+)\][ \t]*(?:\r\n?|\n|$)/i.exec(first.value);
        const type = match?.[1]?.toUpperCase();
        const label = type && labels.get(type);
        const offset = first.position!.start.offset!;
        if (!match || !type || !label || !/^\[![A-Z]+\][ \t]*(?:[\r\n]|$)/i.test(source.slice(offset))) {
          return defaultHandlers.blockquote(state, node);
        }
        first.value = first.value.slice(match[0].length);
        if (!first.value) paragraph.children.shift();
        if (paragraph.children[0]?.type === 'break') paragraph.children.shift();
        if (!paragraph.children.length) node.children.shift();
        const quote = defaultHandlers.blockquote(state, node);
        quote.properties.className = ['toolkit-alert', 'toolkit-alert-' + type.toLowerCase()];
        quote.children.unshift({ type: 'element', tagName: 'strong',
          properties: { className: ['toolkit-alert-label'] },
          children: [{ type: 'text', value: label + ' (' + type + ')' }] });
        return quote;
      },
      footnoteReference(state, node) {
        const sup = defaultHandlers.footnoteReference(state, node);
        const link = sup.children[0];
        if (link?.type === 'element') link.properties.ariaDescribedBy = ['toolkit:footnote-label'];
        return sup;
      },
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
        node.value = node.value.replace(/\r\n?/g, '\n');
        codes.push(node);
        const pre = defaultHandlers.code(state, node);
        // The default renderer appends an extra LF, which changes copied text.
        const code = pre.children[0];
        if (code?.type === 'element') code.children = [{ type: 'text', value: node.value }];
        return pre;
      },
    },
  }).runSync(root);

  const footer = tree.children.at(-1);
  if (footer?.type === 'element' && footer.properties.dataFootnotes) {
    const label = footer.children[0];
    if (label?.type === 'element') label.properties.id = 'toolkit:footnote-label';
  }
  resources.sort((a, b) => a.line - b.line || a.column - b.column);
  return { tree, ...index, resources, codes, diagnostics: sortDiagnostics(diagnostics) };
}
