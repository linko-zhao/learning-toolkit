import { readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import type { Element, ElementContent, Root } from 'hast';
import { getNodeValue, parseTree, type Node, type ParseError } from 'jsonc-parser';
import { visit } from 'unist-util-visit';
import type { Diagnostic } from './diagnostics.js';
import type { convertMarkdown } from './markdown.js';
import type { prepareResources } from './resources.js';
import { identifyResource } from './paths.js';

type Document = ReturnType<typeof convertMarkdown>;
type Section = Document['sections'][number];
type Reference = Document['resources'][number];
type Resources = Awaited<ReturnType<typeof prepareResources>>;
type Location = { file: string; target: string; line: number; column: number };
type Selector = { resource?: string; section?: string[] };
type Collapse = { section: string[]; inToc?: boolean; shortcutLabel?: string };
type Workbench = Selector & { script: string; style?: string };
export type WorkbenchBinding = Workbench & Location & { slot: Element; bytes?: Buffer };
export type SectionNavigation = {
  excluded: Set<string>;
  shortcuts: { id: string; label: string }[];
};
type Action =
  | { kind: 'collapse'; options: Collapse }
  | { kind: 'preview'; options: Selector & { resource: string } }
  | { kind: 'workbench'; options: Workbench };

function nonempty(value: unknown): value is string {
  return typeof value === 'string' && !!value.trim();
}

function validate(kind: string, item: Node): Action | undefined {
  if (item.type !== 'object') return;
  const options = getNodeValue(item);
  const { section, resource, script, style, inToc, shortcutLabel } = options;
  if (section !== undefined && (!Array.isArray(section) || !section.length || !section.every(nonempty))) return;
  if (resource !== undefined && !nonempty(resource)) return;
  const fields = Object.keys(options);
  if (kind === 'collapse' && section && fields.every(k => ['section', 'inToc', 'shortcutLabel'].includes(k)) &&
    (inToc === undefined || typeof inToc === 'boolean') &&
    (shortcutLabel === undefined || (typeof shortcutLabel === 'string' &&
      /[\p{L}\p{N}\p{P}\p{S}]/u.test(shortcutLabel.replace(/[\p{Default_Ignorable_Code_Point}\u2800]/gu, ''))))) {
    return { kind, options };
  }
  if (kind === 'preview' && resource && fields.every(k => ['resource', 'section'].includes(k))) return { kind, options };
  if (kind === 'workbench' && (resource || section) && nonempty(script) &&
    (style === undefined || nonempty(style)) && fields.every(k => ['resource', 'section', 'script', 'style'].includes(k))) {
    return { kind, options };
  }
  return undefined;
}

async function readActions(file: string, diagnostics: Diagnostic[]) {
  const actions: (Action & Location)[] = [];
  let source;
  try {
    const config = path.resolve(file);
    // A symlink followed by '..' can change the file after lexical normalization.
    // Reject ambiguous input before resolving scripts or protecting the destination.
    if (file.split(path.sep).includes('..') && await realpath(file) !== await realpath(config)) throw new Error();
    if (!(await stat(config)).isFile()) throw new Error();
    source = new TextDecoder('utf-8', { fatal: true }).decode(await readFile(config));
  } catch {
    diagnostics.push({ file, target: 'render', severity: 'error', code: 'INVALID_CONFIG', message: '无法读取 UTF-8 配置文件' });
    return actions;
  }
  const starts = [0];
  for (const newline of source.matchAll(/\r\n?|\n/g)) starts.push(newline.index + newline[0].length);
  const location = (offset: number, target: string) => {
    let index = starts.length - 1;
    while (starts[index]! > offset) index--;
    return { file, target, line: index + 1, column: offset - starts[index]! + 1 };
  };
  const error = (offset: number, target: string, message: string) =>
    diagnostics.push({ ...location(offset, target), severity: 'error', code: 'INVALID_CONFIG', message });

  const errors: ParseError[] = [];
  const root = parseTree(source, errors, { disallowComments: true });
  if (errors.length || root?.type !== 'object') {
    error(errors[0]?.offset ?? root?.offset ?? 0, 'render', '配置必须为合法 JSON 对象');
    return actions;
  }
  function checkKeys(node: Node, target: string) {
    const keys = new Map<string, Location>();
    for (const property of node.children ?? []) {
      if (property.type !== 'property') continue;
      const key: string = property.children![0]!.value;
      const previous = keys.get(key);
      if (previous) error(property.offset, target, target + ' 重复字段 ' + key + '，首次出现于第 ' + previous.line + ' 行');
      keys.set(key, location(property.offset, target));
    }
  }
  checkKeys(root, 'render');
  for (const property of root.children ?? []) {
    const kind: string = property.children![0]!.value;
    const list = property.children![1]!;
    if (!['collapse', 'preview', 'workbench'].includes(kind) || list.type !== 'array') {
      error(property.offset, kind, '未知行为或行为值不是数组：' + kind);
      continue;
    }
    for (const [index, item] of (list.children ?? []).entries()) {
      const target = kind + '[' + index + ']';
      checkKeys(item, target);
      const action = validate(kind, item);
      if (action) actions.push({ ...action, ...location(item.offset, target) });
      else {
        const fields = { collapse: 'section、inToc 和 shortcutLabel', workbench: 'script、style 和目标', preview: '目标' };
        error(item.offset, target, '字段缺失、无效或未知，请检查 ' + target + ' 的 ' + fields[kind as keyof typeof fields]);
      }
    }
  }
  return diagnostics.length ? [] : actions;
}

function element(tagName: string, className: string[], children: ElementContent[]): Element {
  return { type: 'element', tagName, properties: className.length ? { className } : {}, children };
}

function disclosure(kind: string, value: string, ...content: ElementContent[]) {
  return element('details', ['lds-disclosure', kind], [
    element('summary', [], [{ type: 'text', value }]), ...content,
  ]);
}

function sourcePanel(ref: Reference, bytes: Buffer) {
  const name = path.basename(ref.pathname);
  const lang = path.extname(name).slice(1).toLowerCase() || 'text';
  const source = new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/\r\n?/g, '\n');
  if (source.includes('\0')) throw new Error();
  const count = source ? source.replace(/\n$/, '').split('\n').length : 0;
  const code = element('code', ['language-' + lang], [{ type: 'text', value: source }]);
  const pre = element('pre', [], [code]);
  pre.properties.dataSourceLines = count;
  return disclosure('ltk-preview', name + ' · ' + lang + ' · ' + count + ' 行', pre);
}

// Inline links can be inside tables, lists or emphasis. Place block controls
// after their enclosing block, never inside a paragraph or an anchor.
function insertPanels(tree: Root | Element, panels: Map<Element, Element>) {
  for (let i = tree.children.length - 1; i >= 0; i--) {
    const node = tree.children[i]!;
    if (node.type !== 'element') continue;
    if (node.properties.dataFootnotes) {
      visit(node, 'element', child => {
        if (child.tagName === 'li') {
          insertPanels(child, panels);
          return 'skip';
        }
        return undefined;
      });
    } else {
      const after: Element[] = [];
      visit(node, 'element', child => {
        const panel = panels.get(child);
        if (panel) after.push(panel);
      });
      if (after.length) tree.children.splice(i + 1, 0, ...after);
    }
  }
}

// Close inner sections first, so a parent disclosure includes all child panels.
function wrapSections(doc: Document, actions: Map<Section, Element>) {
  const children = doc.tree.children;
  for (const section of doc.sections.slice().reverse()) {
    const control = actions.get(section);
    if (!control) continue;
    const start = children.findIndex(node => node.type === 'element' && node.properties.id === section.id);
    const next = doc.headings.find(h => h.line > section.endLine);
    const end = children.findIndex(node => node.type === 'element' &&
      (node.properties.dataFootnotes || (next && (node.properties.id === next.id || node.properties.dataSection === next.id))));
    const stop = end < 0 ? children.length : end;
    if (control.tagName === 'details') {
      control.properties.dataSection = section.id;
      const contents = children.splice(start, stop - start, control);
      for (const child of contents) if (child.type !== 'doctype') control.children.push(child);
    } else children.splice(stop, 0, control);
  }
}

function configureSections(doc: Document, collapsed: Map<Section, Collapse & Location>,
  controls: Map<Section, Element>, diagnostics: Diagnostic[]): SectionNavigation {
  const excluded = new Set<string>();
  const shortcuts: SectionNavigation['shortcuts'] = [];
  const labels = new Map<string, Location>();
  const ordered = doc.sections.filter(section => collapsed.has(section));
  for (const section of ordered) {
    const { inToc, shortcutLabel, file, line, column, target } = collapsed.get(section)!;
    const error = (message: string) =>
      diagnostics.push({ file, line, column, target, code: 'BINDING_CONFLICT', severity: 'error', message: target + ' ' + message });
    const ancestors = ordered.filter(parent => parent.line < section.line && section.line <= parent.endLine);
    const excludedBy = ancestors.find(parent => collapsed.get(parent)!.inToc === false);
    if (inToc === true && excludedBy) {
      error('不能纳入目录，祖先章节已由 ' + collapsed.get(excludedBy)!.target + ' 排除');
    }
    if (inToc === false) {
      for (const heading of doc.headings) {
        if (heading.line >= section.line && heading.line <= section.endLine) excluded.add(heading.id);
      }
    }
    if (shortcutLabel === undefined) continue;
    if (ancestors.length) {
      error('快捷入口在 ' + collapsed.get(ancestors.at(-1)!)!.target + ' 的默认折叠范围内，无法独立到达');
      continue;
    }
    // Direction controls and discretionary line breaks do not distinguish
    // labels. Preserve shaping controls such as joiners and variation selectors.
    const key = shortcutLabel.replace(/[\p{Bidi_Control}\u00ad\u200b\u2060\ufeff]/gu, '')
      .normalize('NFC').replace(/\s+/gu, ' ').trim();
    const previous = labels.get(key);
    if (previous) {
      error('快捷入口标签与第 ' + previous.line + ' 行 ' + previous.target + ' 重复');
      continue;
    }
    labels.set(key, { file, line, column, target });
    const id = 'toolkit:section:' + section.id;
    const summary = controls.get(section)!.children[0] as Element;
    summary.properties.id = id;
    shortcuts.push({ id, label: shortcutLabel });
  }
  if (excluded.size) {
    // The LDS runtime only adds a focus target to titles listed in the TOC.
    visit(doc.tree, 'element', node => {
      const { id } = node.properties;
      if ((node.tagName === 'h2' || node.tagName === 'h3') && typeof id === 'string' && excluded.has(id)) {
        node.properties.tabIndex = -1;
      }
    });
  }
  return { excluded, shortcuts };
}

export async function applyBindings(doc: Document, file: string, config: string, resources: Resources, resourceRoot?: string) {
  const diagnostics: Diagnostic[] = [];
  const workbenches: WorkbenchBinding[] = [];
  const actions = await readActions(config, diagnostics);
  const claims = new Map<Section | Reference, Location>();
  const panels = new Map<Element, Element>();
  const sections = new Map<Section, Element>();
  const collapsed = new Map<Section, Collapse & Location>();
  const input = path.resolve(file);
  const root = path.resolve(resourceRoot ?? path.dirname(input));
  const notes = new Set<Element>();
  const footer = doc.tree.children.at(-1);
  if (footer?.type === 'element' && footer.properties.dataFootnotes) {
    visit(footer, 'element', node => { notes.add(node); });
  }

  for (const action of actions) {
    const { target, line, column } = action;
    const at = { file: config, target, line, column };
    const error = (code: string, message: string) =>
      diagnostics.push({ ...at, code, message, severity: 'error' });
    function unique<T extends { line: number; column: number }>(matches: T[]): T | undefined {
      if (matches.length === 1) return matches[0];
      if (!matches.length) error('MISSING_TARGET', '找不到绑定目标：' + target);
      else error('AMBIGUOUS_TARGET', target + ' 目标不唯一，候选位置：' + matches.map(m => file + ':' + m.line + ':' + m.column).join('、'));
      return undefined;
    }

    const { section } = action.options;
    const resource = action.kind === 'collapse' ? undefined : action.options.resource;
    const scope = section && unique(doc.sections.filter(s => section.length === 1 ? s.text === section[0] :
      section.length === s.path.length && section.every((part, i) => s.path[i] === part)));
    if (section && !scope) continue;
    let ref: Reference | undefined;
    let bytes: Buffer | undefined;
    if (resource) {
      try {
        const { identity } = await identifyResource(resource, input, root);
        resources.aliases.add(path.resolve(path.dirname(input), resource));
        const asset = resources.assets.get(identity);
        const links = asset?.references.filter(r => r.kind === 'link' &&
          (!scope || (!notes.has(r.node) && r.line >= scope.line && r.line <= scope.endLine))) ?? [];
        ref = unique(links);
        if (!ref) continue;
        bytes = asset!.bytes;
      } catch {
        error('INVALID_TARGET', '资源路径无效、越界或不存在：' + resource);
        continue;
      }
    }
    const key = ref ?? scope!;
    const previous = claims.get(key);
    if (previous) {
      error('BINDING_CONFLICT', target + ' 与第 ' + previous.line + ' 行 ' + previous.target + ' 重复或冲突');
      continue;
    }
    claims.set(key, at);
    if (action.kind === 'collapse') {
      sections.set(scope!, disclosure('ltk-section', scope!.text));
      collapsed.set(scope!, { ...action.options, ...at });
    } else if (action.kind === 'preview') {
      try {
        panels.set(ref!.node, sourcePanel(ref!, bytes!));
      } catch {
        error('INVALID_PREVIEW', '预览需要 UTF-8 文本文件：' + resource);
      }
    } else {
      const slot = element('div', [], []);
      if (ref) panels.set(ref.node, slot);
      else sections.set(scope!, slot);
      workbenches.push({ ...at, ...action.options, slot, ...(bytes ? { bytes } : {}) });
    }
  }
  if (panels.size) insertPanels(doc.tree, panels);
  wrapSections(doc, sections);
  return { diagnostics, workbenches, sectionNavigation: configureSections(doc, collapsed, sections, diagnostics) };
}
