import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../vendor/lds/', import.meta.url);
const lock = fileURLToPath(new URL('vendor-lock.json', root));
export const ldsVersion = '0.3.0';
const zipDigest = 'e7e5f5b5c726ea00693cc284d4ffe4f92e5750adf648fa392e10f98342e9aa11';

// Original bytes from the verified ZIP, in cascade order.
const assets = {
  'styles/tokens.css': 'c0f3daf75d4e4b8298520c9898ad27858ded4e3b163346814a04d9e4bd4ae847',
  'styles/foundations.css': '5daadcb4d80208553122cded9b943a4a0411734517661e5570d4294e5209eb75',
  'styles/layout.css': 'e1a14400cf15f93c26d2821fb8ebc13c563a4d15318cb94ddd587ad674d3451f',
  'styles/components.css': '245293d2b17a55509c238e1f090ca040e4ac7ebc604bc266b6e2d270f9c48f8e',
  'styles/controls.css': 'b874ef53575cbfdd7bb18a770466502153cc16c381c2ab69ce9ff3c039ad231c',
  'diagrams/figure.css': '2fc503c6fe4c5f9069b1d655335d3aade066f77115a788f20352d646f23b8998',
  'runtime/figure.js': '80a6960233b71ea4376f1d9e89508ae9f363ba5d77c3ea90d631867b662804d3',
  'runtime/page-shell.js': 'fe42c0b18361be25cf42ba06308b43c8631119b4a347c6e3888e674c804e556a',
};
const paths = Object.keys(assets).map(name => fileURLToPath(new URL(name, root)));
export const ldsFiles = [lock, ...paths];

export function loadLds(figures = false) {
  const release = JSON.parse(readFileSync(lock, 'utf8'));
  if (release?.version !== ldsVersion || release.sha256 !== zipDigest ||
      release.releaseUrl !== `https://github.com/linko-zhao/learning-design-system/releases/tag/v${ldsVersion}`) {
    throw new Error('LDS vendor-lock.json 与固定版本不匹配');
  }
  const css: string[] = [];
  let js = '';
  let figureJs = '';
  for (const [name, digest] of Object.entries(assets)) {
    if (!figures && (name.includes('figure.') || name === 'styles/controls.css')) continue;
    const data = readFileSync(new URL(name, root));
    if (createHash('sha256').update(data).digest('hex') !== digest) {
      throw new Error('LDS 文件摘要不匹配：' + name);
    }
    if (name.endsWith('.css')) css.push(data.toString());
    else if (name === 'runtime/figure.js') figureJs = data.toString();
    else js = data.toString();
  }
  return { css: css.join('\n'), js, figureJs };
}
