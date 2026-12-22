import type { Element } from 'hast';
import { toHtml } from 'hast-util-to-html';
import { loadLds } from './lds.js';
import type { convertMarkdown } from './markdown.js';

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

// A table may itself be nested in a blockquote or list. Keep the indexed tree reusable.
function layout(node: Element): Element {
  if (node.tagName === 'table') {
    return {
      type: 'element', tagName: 'div',
      properties: { className: ['lds-table-scroll', 'lds-local-scroll'], tabIndex: 0, role: 'region', ariaLabel: '表格' },
      children: [{ ...node, properties: { ...node.properties, className: ['lds-table'] } }],
    };
  }
  return { ...node, children: node.children.map(child => child.type === 'element' ? layout(child) : child) };
}

export function renderPage({ title, headings, tree }: Document): string {
  const { css, js } = loadLds();
  const toc = navigation(headings);
  const fallback = headings.some(h => h.depth === 1) ? '' : `<h1>${text(title)}</h1>`;
  const body = toHtml({ ...tree, children: tree.children.map(node => node.type === 'element' ? layout(node) : node) });
  // The colon in the skip target is outside the Markdown heading ID alphabet.
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${text(title)}</title>
<style>
${css}
:root { --lds-header-height: 0px; }
.lds-reading { padding-block: var(--space-8); overflow-wrap: anywhere; }
.lds-reading img { max-inline-size: 100%; block-size: auto; }
.lds-reading blockquote { margin-inline: 0; padding-inline-start: var(--space-4); border-inline-start: 3px solid var(--border-strong); }
.lds-table-scroll { margin-block-end: var(--space-4); }
.lds-toc ul ul { padding-inline-start: var(--space-4); }
</style>
</head>
<body>
<a class="lds-skip-link" href="#toolkit:content">跳到正文</a>
<div class="lds-page-shell">
${toc}
<main id="toolkit:content" class="lds-page-content" tabindex="-1">
<article class="lds-reading">${fallback}${body}</article>
</main>
</div>
${toc ? `<script>\n${js}\n</script>` : ''}
</body>
</html>\n`;
}
