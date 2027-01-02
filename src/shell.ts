import type { SectionNavigation } from './bindings.js';
import type { DirectoryOutput } from './directory.js';
import { codeCss, codeJs } from './highlight.js';
import type { Element, ElementContent } from 'hast';
import { toHtml } from 'hast-util-to-html';
import { visit } from 'unist-util-visit';
import { loadLds } from './lds.js';
import type { convertMarkdown } from './markdown.js';
import { noticeComment } from './notice.js';

type Document = ReturnType<typeof convertMarkdown>;
type Heading = Document['headings'][number];

function text(value: string) {
  return toHtml({ type: 'text', value });
}

function navigation(headings: Heading[]) {
  type Item = { heading: Heading; children: Item[] };
  const items: Item[] = [];
  let parent: Item | undefined;
  for (const heading of headings) {
    const item: Item = { heading, children: [] };
    if (heading.depth === 1) parent = undefined;
    if (heading.depth === 2) {
      items.push(item);
      parent = item;
    }
    if (heading.depth === 3) (parent?.children ?? items).push(item);
  }

  function list(entries: Item[]): string {
    if (!entries.length) return '';
    return '<ul>' + entries.map(({ heading, children }) =>
      `<li><a href="#${encodeURIComponent(heading.id)}">${text(heading.text || heading.id)}</a>${list(children)}</li>`
    ).join('') + '</ul>';
  }
  return items.length ? `<details class="lds-toc" open><summary>目录</summary>
<nav aria-label="目录">${list(items)}</nav></details>` : '';
}

const tableFontSize = 14;

// Estimate advances in table-text ems. LDS code is 15px with a typical
// monospace advance of 0.6em for ASCII. Other text uses proportional classes.
function glyphWidth(character: string, monospace: boolean): number {
  if (/[^\x00-\x7f]/.test(character)) return 1;
  if (monospace) return (15 * 0.6) / tableFontSize;
  if (/[MWmw@%]/.test(character)) return 1;
  if (/[ABDGHKNOQRUVXhnu&]/.test(character)) return 0.8;
  // Underscores in identifiers take a regular advance, unlike narrow punctuation.
  if (/[ "'.,:;!`IJfijlrt]/.test(character)) return 0.45;
  return 0.6;
}

function cellWidth(node: ElementContent, monospace = false): number {
  if (node.type === 'text') {
    let width = 0;
    for (const character of node.value.normalize('NFC').replace(/\p{Mn}/gu, '')) {
      width += glyphWidth(character, monospace);
    }
    return width;
  }
  if (node.type !== 'element') return 0;
  if (node.tagName === 'img') return 18;
  return node.children.reduce((width, child) => width + cellWidth(child, monospace || node.tagName === 'code'), 0);
}

function tableLayout(node: Element, ordinal: number, quoteDepth: number): Element {
  const table = structuredClone(node);
  table.properties.className = ['lds-table'];
  const columns: number[] = [];
  visit(table, 'element', row => {
    if (row.tagName !== 'tr') return;
    let column = 0;
    for (const cell of row.children) {
      if (cell.type !== 'element') continue;
      if (cell.tagName === 'th') cell.properties.scope = 'col';
      columns[column] = Math.max(columns[column] ?? 0, cellWidth(cell));
      column++;
    }
    return 'skip';
  });
  const textWidth = columns.reduce((width, cell) => width + cell, 0);
  // At 320px, the reading shell has two 18px gutters. Each quote takes
  // 16px of padding and a 3px border, and each table column takes 24px of padding.
  const quotedWidth = 320 - 2 * 18 - quoteDepth * (16 + 3);
  const overflowsQuote = quoteDepth > 0 && textWidth * tableFontSize + columns.length * 24 > quotedWidth;
  const needsCue = columns.length >= 5 || textWidth + columns.length * 2 >= 18 || overflowsQuote;
  const cueId = `toolkit:table-cue-${ordinal}`;
  const region: Element = {
    type: 'element', tagName: 'div',
    properties: {
      className: ['lds-table-scroll', 'lds-local-scroll'], tabIndex: 0, role: 'region', ariaLabel: '表格',
      ...(needsCue ? { ariaDescribedBy: [cueId] } : {}),
    },
    children: [table],
  };
  if (!needsCue) return region;
  return {
    type: 'element', tagName: 'div', properties: { className: ['ltk-table-with-cue'] },
    children: [region, {
      type: 'element', tagName: 'p', properties: { className: ['lds-scroll-cue'], id: cueId },
      children: [{ type: 'text', value: '表格超出显示区域时可横向滚动，聚焦后可用方向键。' }],
    }],
  };
}

// A table may itself be nested in a blockquote or list. Keep the indexed tree reusable.
function layout(node: Element, features: { figures: boolean; code: boolean; tables: number }, quoteDepth = 0): Element {
  const image = node.children[0];
  if (node.tagName === 'p' && node.children.length === 1 && image?.type === 'element' && image.tagName === 'img') {
    features.figures = true;
    const title = image.properties.title;
    const media: Element = {
      type: 'element', tagName: 'div', properties: { className: ['lds-figure-media'] }, children: [image],
    };
    const children = [media];
    if (typeof title === 'string' && title) {
      children.push({
        type: 'element', tagName: 'figcaption', properties: { className: ['lds-figure-caption'] },
        children: [{ type: 'text', value: title }],
      });
    }
    return { type: 'element', tagName: 'figure', properties: { className: ['lds-figure'] }, children };
  }
  const classes = node.properties.className;
  if (Array.isArray(classes) && classes.includes('ltk-code')) {
    features.code = true;
    return node;
  }
  if (node.tagName === 'table') return tableLayout(node, ++features.tables, quoteDepth);
  const childQuoteDepth = quoteDepth + (node.tagName === 'blockquote' ? 1 : 0);
  return { ...node, children: node.children.map(child => child.type === 'element' ? layout(child, features, childQuoteDepth) : child) };
}

// Complement LDS 0.3.0 without changing the locked runtime or history entries.
function restoreHeading() {
  function sync(reload: boolean) {
    const target = document.querySelector<HTMLElement>('article :is(h2,h3,summary[id]):target');
    const active = document.activeElement;
    if (!target || (active !== document.body && !(active instanceof HTMLHeadingElement) &&
      !active?.matches('summary[id]'))) return;
    const rect = target.getBoundingClientRect();
    if (rect.height && rect.top >= 0 && rect.top < innerHeight) {
      target.focus({ preventScroll: true });
    } else if (reload && active === target && target.closest('details[open]') &&
      document.querySelector('.lds-toc a[href="#' + encodeURIComponent(target.id) + '"]')) {
      // Chromium can restore a stale scroll offset after the other sections
      // have collapsed. Only realign a fragment the browser itself focused.
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }
  window.addEventListener('hashchange', () => sync(false));
  if ((performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming)?.type === 'reload') {
    window.addEventListener('pageshow', () => requestAnimationFrame(() => sync(true)), { once: true });
  }
}

export function renderPage({ title, headings, tree }: Document, directory?: DirectoryOutput,
  enhanced = false, workbench = '', sectionNavigation?: SectionNavigation): string {
  const features = { figures: false, code: false, tables: 0 };
  const toc = navigation(sectionNavigation ? headings.filter(heading => !sectionNavigation.excluded.has(heading.id)) : headings);
  const shortcuts = sectionNavigation?.shortcuts.length ?
    '<nav class="ltk-section-shortcuts" aria-label="章节快捷入口"><ul>' +
    sectionNavigation.shortcuts.map(({ id, label }) =>
      `<li><a href="#${encodeURIComponent(id)}">${text(label)}</a></li>`).join('') + '</ul></nav>\n' : '';
  const fallback = headings.some(h => h.depth === 1) ? '' : `<h1>${text(title)}</h1>`;
  const body = toHtml({ ...tree, children: tree.children.map(node => node.type === 'element' ? layout(node, features) : node) });
  const { css, js, figureJs } = loadLds(features.figures);
  function script(name: string, source: string) {
    return directory
      ? `<script src="${directory.add('scripts', name, source)}"></script>`
      : `<script>\n${source}\n</script>`;
  }
  const styles = `
${css}
${features.code || enhanced ? codeCss : ''}
:root { --lds-header-height: 0px; }
.lds-reading { padding-block: var(--space-8); overflow-wrap: anywhere; }
.lds-reading img { max-inline-size: 100%; block-size: auto; }
.lds-reading blockquote { margin-inline: 0; padding-inline-start: var(--space-4); border-inline-start: 3px solid var(--border-strong); }
.lds-reading .toolkit-alert { padding: var(--space-4); background: var(--architecture-bg); border-color: var(--architecture-text); }
.toolkit-alert-label { display: block; margin-block-end: var(--space-2); }
.toolkit-alert > :last-child { margin-block-end: 0; }
.lds-reading .toolkit-alert-tip { background: var(--theory-bg); border-color: var(--theory-text); }
.lds-reading .toolkit-alert-important { background: var(--extension-bg); border-color: var(--extension-text); }
.lds-reading :is(.toolkit-alert-warning, .toolkit-alert-caution) { background: var(--warning-bg); border-color: var(--warning-text); }
.lds-table :is(th,td)[align=right] { text-align: right; }
.lds-table :is(th,td)[align=center] { text-align: center; }
.lds-table :is(th,td)[align=left] { text-align: left; }
.lds-table-scroll { margin-block-end: var(--space-4); }
.ltk-table-with-cue { margin-block-end: var(--space-4); }
.ltk-table-with-cue > .lds-table-scroll { margin-block-end: 0; }
.lds-toc ul ul { padding-inline-start: var(--space-4); }
`;
  const stylesheet = directory
    ? `<link rel="stylesheet" href="${directory.add('styles', 'lesson.css', styles)}">`
    : `<style>${styles}</style>`;
  // The colon in the skip target is outside the Markdown heading ID alphabet.
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${text(title)}</title>
${noticeComment()}
${stylesheet}
</head>
<body>
<a class="lds-skip-link" href="#toolkit:content">跳到正文</a>
<div class="lds-page-shell">
${toc}
<main id="toolkit:content" class="lds-page-content" tabindex="-1">
<article class="lds-reading">${shortcuts}${fallback}${body}</article>
</main>
</div>
${toc || sectionNavigation?.excluded.size || shortcuts ?
    script('page-shell.js', (toc ? js : '') + `\n(${restoreHeading})();`) : ''}
${features.code || enhanced ? script('code.js', codeJs) : ''}
${figureJs ? script('figure.js', figureJs) : ''}
${workbench ? script('workbench.js', workbench) : ''}
</body>
</html>\n`;
}
