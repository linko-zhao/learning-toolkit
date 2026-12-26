// Run in a private directory. Neither Puppeteer configuration nor CLI logging
// may come from the course directory or reach the caller's JSON stream.
import { readFile, writeFile } from 'node:fs/promises';
import { renderMermaid } from '@mermaid-js/mermaid-cli';
import puppeteer, { PuppeteerError } from 'puppeteer';
import { isSafeSvg } from './svg.js';

export type Diagram = { svg: string; alt: string } | { error: string };

const sources: string[] = JSON.parse(await readFile('sources.json', 'utf8'));
const entry = new URL('../dist/index.html', import.meta.resolve('@mermaid-js/mermaid-cli')).href;
const browser = await puppeteer.launch({
  browser: 'chrome',
  headless: 'shell',
  pipe: true, // Control the browser without opening a local debugging port.
  args: process.env.LEARNING_TOOLKIT_NO_SANDBOX === '1' ? ['--no-sandbox'] : [],
}).catch(() => {
  // Signal a launch failure without forwarding local paths or browser logs.
  process.exit(2);
});
try {
  const context = await browser.createBrowserContext();
  const newPage = context.newPage.bind(context);
  context.newPage = async () => {
    const page = await newPage();
    // The official CLI fulfills its local package requests through interception.
    await page.setOfflineMode(true);
    await page.setRequestInterception(true);
    page.on('request', request => {
      if (request.url() === entry && request.isNavigationRequest()) return request.continue();
      if (request.url().startsWith('https://mermaid-cli-intercept.invalid/') &&
          ['script', 'stylesheet', 'font'].includes(request.resourceType())) return;
      // Higher priority than the CLI's default continue for non-package requests.
      return request.abort('blockedbyclient', 10);
    });
    return page;
  };

  const results: Diagram[] = [];
  for (const source of sources) {
    // Keep diagram text from overriding the renderer's security or font settings.
    if (/^\s*---\s*$|%%\s*\{/m.test(source)) {
      results.push({ error: '请移除 Mermaid 内部配置，使用固定的静态渲染设置' });
      continue;
    }
    try {
      const { data, title, desc } = await renderMermaid(context, source, 'svg', {
        svgId: 'diagram',
        fontEmbed: false,
        mermaidConfig: {
          htmlLabels: false,
          securityLevel: 'strict',
          fontFamily: 'Noto Sans CJK SC',
          deterministicIds: true,
          deterministicIDSeed: 'learning-toolkit',
        },
      });
      const svg = Buffer.from(data).toString();
      results.push(isSafeSvg(svg)
        ? { svg, alt: title || desc || 'Mermaid 图示' }
        : { error: '生成的 SVG 包含非静态内容或外部引用' });
    } catch (error) {
      // Mermaid can quote the diagram even on the first line of a parse error.
      // Node filesystem and module errors can expose absolute package paths.
      // Navigation and package loading failures can be plain Errors.
      if (!(error instanceof Error) || error instanceof PuppeteerError || !browser.connected ||
          ('code' in error && typeof error.code === 'string' &&
            ('syscall' in error || error.code.startsWith('ERR_') || error.code === 'MODULE_NOT_FOUND')) ||
          /^(?:net::ERR_|Failed to load |Failed to fetch dynamically imported module:)/.test(error.message)) {
        throw error;
      }
      // Exclude Puppeteer's internal stack frames and absolute installation paths.
      const message = error.message.split('\n').filter(line => !line.includes('mermaid-cli-intercept.invalid')).slice(0, 4).join('\n');
      results.push({ error: message || '无法解析图示' });
    }
  }
  await writeFile('results.json', JSON.stringify(results));
} finally {
  await browser.close();
}
