import type { WorkbenchBinding } from './bindings.js';
import type { Diagnostic } from './diagnostics.js';

type Load = (pathname: string, sourceFile: string) => Promise<{ bytes: Buffer }>;

// Each function body runs in a fresh scope. Only the course's own trusted scripts
// may be supplied here. Shadow DOM scopes styles, not JavaScript side effects.
const runtime = String.raw`
  const factories = new Map();
  async function start(host) {
    host.dataset.state = 'loading';
    try {
      const { script, style, data } = instances[host.dataset.workbench];
      if (!factories.has(script)) {
        factories.set(script, new Function('"use strict";\n' + sources[script] + '\nreturn mount;'));
      }
      const mount = factories.get(script)();
      const root = host.attachShadow({ mode: 'open' });
      if (style !== undefined) {
        const sheet = document.createElement('style');
        sheet.textContent = sources[style];
        root.append(sheet);
      }
      const container = document.createElement('div');
      root.append(container);
      host.hidden = false;
      await mount(container, data === undefined ? undefined : JSON.parse(sources[data]));
      host.dataset.state = 'ready';
    } catch {
      host.shadowRoot?.replaceChildren(document.createElement('slot'));
      host.textContent = '工作台加载失败，请继续阅读静态说明。';
      host.dataset.state = 'error';
      host.hidden = false;
    }
  }
  document.querySelectorAll('[data-workbench]:not([data-state])').forEach(start);
`;

export async function prepareWorkbenches(bindings: readonly WorkbenchBinding[], load: Load) {
  const diagnostics: Diagnostic[] = [];
  const sources = new Map<string, number>();
  const instances: { script: number; style?: number; data?: number }[] = [];
  const decoder = new TextDecoder('utf-8', { fatal: true });
  function intern(source: string) {
    if (!sources.has(source)) sources.set(source, sources.size);
    return sources.get(source)!;
  }

  for (const binding of bindings) {
    const { file, target, line, column, slot } = binding;
    function error(field: string, message: string) {
      diagnostics.push({ file, target: target + '.' + field, line, column,
        severity: 'error', code: 'WORKBENCH_' + field.toUpperCase(), message });
    }
    async function read(field: 'script' | 'style', pathname: string) {
      try {
        const source = decoder.decode((await load(pathname, file)).bytes);
        if (field === 'script' && !source.trim()) {
          error(field, '工作台脚本为空：' + pathname);
          return;
        }
        // Require self-contained CSS. The course owns any effects of its JavaScript.
        if (field === 'style' && /\\|@import|(?:url|image-set|image|src)\s*\(/i.test(source.replace(/\/\*[^]*?\*\//g, ''))) {
          error(field, '工作台样式不支持外部引用或 CSS 转义：' + pathname);
          return;
        }
        return intern(source);
      } catch (cause) {
        error(field, (cause instanceof RangeError ? '工作台资源超出允许根目录：' : '无法读取 UTF-8 工作台资源：') + pathname);
        return;
      }
    }
    const script = await read('script', binding.script);
    const style = binding.style === undefined ? undefined : await read('style', binding.style);
    let data;
    if (binding.bytes) {
      try {
        const json = decoder.decode(binding.bytes);
        JSON.parse(json);
        data = intern(json);
      } catch {
        error('resource', '工作台数据不是有效的 UTF-8 JSON：' + binding.resource);
      }
    }
    if (script === undefined) continue;
    slot.properties.hidden = true;
    slot.properties.dataWorkbench = String(instances.length);
    instances.push({ script, ...(style !== undefined && { style }), ...(data !== undefined && { data }) });
  }

  // Keep literal closing tags out of inline script text, including those in JSON.
  const payload = JSON.stringify({ sources: [...sources.keys()], instances }).replaceAll('<', '\\u003c');
  const js = instances.length ? `(() => { const { sources, instances } = ${payload};${runtime}})();` : '';
  return { diagnostics, js };
}
