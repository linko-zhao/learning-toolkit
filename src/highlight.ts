import type { Element, Root } from 'hast';
import type { BundledLanguage } from 'shiki';

async function decorate(pre: Element, code: Element, source: string): Promise<Element> {
  const classes = code.properties.className;
  const label = Array.isArray(classes) ? String(classes[0] ?? '').replace(/^language-/, '') : '';
  const lang = label.toLowerCase();
  const preview = pre.properties.dataSourceLines !== undefined;
  if (!preview && lang === 'mermaid') return pre;

  if (lang) {
    // Shiki's shorthand reuses a singleton and loads grammars on demand.
    const { bundledLanguages, codeToHast } = await import('shiki');
    const known = Object.hasOwn(bundledLanguages, lang);
    if (known || preview) {
      const result = await codeToHast(source, {
        lang: known ? lang as BundledLanguage : 'text',
        // Wall-clock cutoffs silently truncate tokens under load. Use a fixed length bound.
        tokenizeTimeLimit: 0,
        tokenizeMaxLineLength: 20000,
        themes: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' },
      });
      const block = result.children[0];
      const tokens = block?.type === 'element' && block.children[0];
      if (!tokens || tokens.type !== 'element' || tokens.tagName !== 'code') {
        throw new Error('Shiki 未生成代码节点');
      }
      code.children = tokens.children;
      // Shiki includes a final empty span after a trailing newline.
      if (preview && (!source || source.endsWith('\n'))) code.children.pop();
      pre.properties.style = block.properties.style;
    }
  }
  pre.properties.className = ['lds-code'];
  pre.properties.tabIndex = 0;
  pre.properties.ariaLabel = (label || '纯文本') + ' 代码';
  return {
    type: 'element', tagName: 'div', properties: { className: ['ltk-code'] },
    children: [{
      type: 'element', tagName: 'div', properties: { className: ['ltk-code-tools'] },
      children: [{
        type: 'element', tagName: 'span', properties: { className: ['ltk-code-language'] },
        children: [{ type: 'text', value: label || '纯文本' }],
      }],
    }, pre],
  };
}

export async function highlightCode(tree: Root | Element): Promise<void> {
  for (const [index, child] of tree.children.entries()) {
    if (child.type !== 'element') continue;
    if (child.tagName !== 'pre') {
      await highlightCode(child);
      continue;
    }
    const code = child.children[0];
    if (code?.type !== 'element' || code.tagName !== 'code') continue;
    const text = code.children[0];
    if (text?.type === 'text') tree.children[index] = await decorate(child, code, text.value);
  }
}

export const codeCss = `
/* Keep hidden headings in document order for LDS scroll tracking. */
.ltk-section:not([open]) { position: relative; }
.ltk-section:not([open]) :is(h2,h3,.ltk-section) { position: absolute; top: 0; margin: 0; }
.ltk-preview pre { max-block-size: 55vh; overflow: auto; counter-reset: source; }
.ltk-preview code > .line::before {
  counter-increment: source; content: counter(source);
  display: inline-block; min-inline-size: 3ch; margin-inline-end: 1.5ch;
  text-align: end; color: var(--text-secondary); user-select: none;
}
.lds-reading .lds-disclosure { margin-block-end: var(--space-4); }
.ltk-code-tools {
  display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2);
  font: var(--font-size-support)/var(--font-leading-ui) var(--font-text);
}
.ltk-code-language {
  margin-inline-end: auto; font-family: var(--font-code); color: var(--text-secondary);
}
.ltk-code-tools button {
  min-block-size: var(--control-min); padding-inline: var(--space-2);
  background: transparent; border: 0; border-radius: var(--radius-small);
  color: var(--link-text); cursor: pointer; font: inherit;
}
.ltk-code-tools button:is(:hover,[aria-pressed=true]) { background: var(--bg-hover); text-decoration: underline; }
.ltk-code pre { white-space: pre; overflow-wrap: normal; }
.ltk-code pre.ltk-wrap { white-space: pre-wrap; overflow-wrap: anywhere; }
@media (prefers-color-scheme: dark) {
  .ltk-code pre { background: var(--shiki-dark-bg, #010409) !important; }
  .ltk-code pre, .ltk-code pre span[style] { color: var(--shiki-dark, #fff) !important; }
}
`;

// Runtime controls are added only when scripting is available.
function initCode() {
  // Reveal ancestors before native fragment scrolling (also for repeated
  // clicks on the same link, which do not dispatch hashchange).
  if (document.querySelector('.ltk-section')) {
    function reveal(hash: string) {
      let id;
      try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
      const target = document.getElementById(id);
      let parent = target?.closest<HTMLDetailsElement>('.ltk-section:not([open])');
      while (parent) {
        parent.open = true;
        parent = parent.parentElement?.closest<HTMLDetailsElement>('.ltk-section:not([open])');
      }
    }
    document.addEventListener('click', event => {
      if (!(event.target instanceof Element) || event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
      if (link) reveal(link.hash);
    }, true);
    window.addEventListener('popstate', () => reveal(location.hash));
    window.addEventListener('hashchange', () => reveal(location.hash));
    reveal(location.hash);
  }

  for (const tools of document.querySelectorAll('.ltk-code-tools')) {
    const pre = tools.nextElementSibling!;
    const code = pre.querySelector('code')!;
    const wrap = document.createElement('button');
    wrap.textContent = '换行';
    wrap.setAttribute('aria-pressed', 'false');
    wrap.onclick = () => {
      wrap.setAttribute('aria-pressed', String(pre.classList.toggle('ltk-wrap')));
    };
    const copy = document.createElement('button');
    copy.textContent = '复制';
    copy.setAttribute('aria-live', 'polite');
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(code.textContent!);
        copy.textContent = '已复制';
      } catch {
        window.getSelection()?.selectAllChildren(code);
        copy.textContent = '请手动复制';
      }
      setTimeout(() => { copy.textContent = '复制'; }, 2000);
    };
    tools.append(wrap, copy);
  }
}

export const codeJs = '(' + initCode.toString() + ')();';
