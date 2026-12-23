import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import type { Diagnostic } from './diagnostics.js';
import type { convertMarkdown } from './markdown.js';
import { identifyResource } from './paths.js';
import { isSafeSvg } from './svg.js';

// Use bytes rather than the extension so a renamed SVG cannot skip the static image policy.
function imageType(bytes: Buffer): string | undefined {
  if (bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'image/png';
  if (bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))) return 'image/jpeg';
  const header = bytes.toString('latin1', 0, 12);
  if (header.startsWith('GIF87a') || header.startsWith('GIF89a')) return 'image/gif';
  if (header.startsWith('RIFF') && header.endsWith('WEBP')) return 'image/webp';
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return undefined;
  }
  return isSafeSvg(text) ? 'image/svg+xml' : undefined;
}

type References = ReturnType<typeof convertMarkdown>['resources'];
type Asset = {
  filename: string;
  bytes: Buffer;
  sha256: string;
  references: References;
};

function resourceError(error: unknown, pathname: string) {
  if (error instanceof RangeError) {
    return { code: 'RESOURCE_OUTSIDE_ROOT', message: '本地资源超出允许根目录：' + pathname };
  }
  if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
    return { code: 'MISSING_RESOURCE', message: '本地资源不存在：' + pathname };
  }
  return { code: 'INVALID_RESOURCE', message: '本地资源不可读或路径无效：' + pathname };
}

// Keep per-occurrence names and fragments even when aliases share one underlying file.
function embed(asset: Asset, file: string, diagnostics: Diagnostic[]) {
  const encoded = asset.bytes.toString('base64');
  const mime = asset.references.some(ref => ref.kind === 'image') ? imageType(asset.bytes) : undefined;
  for (const { pathname, fragment, node, kind, line, column } of asset.references) {
    if (kind === 'link') {
      node.properties.download = path.basename(pathname);
      node.properties.href = 'data:application/octet-stream;base64,' + encoded;
      if (fragment) {
        diagnostics.push({ file, line, column, code: 'ATTACHMENT_FRAGMENT', severity: 'warning',
          message: '附件不支持跨页跳转，将下载完整文件：' + pathname });
      }
    } else if (mime) {
      const suffix = fragment === undefined ? '' : '#' + encodeURIComponent(fragment);
      node.properties.src = `data:${mime};base64,${encoded}` + suffix;
    } else {
      diagnostics.push({ file, line, column, code: 'INVALID_IMAGE', severity: 'error',
        message: '图片格式不支持或 SVG 不安全：' + pathname });
    }
  }
}

export async function prepareResources(
  references: References,
  file: string,
  resourceRoot?: string,
) {
  const diagnostics: Diagnostic[] = [];
  const assets = new Map<string, Asset>();
  const source = path.resolve(file);
  const root = resourceRoot ? path.resolve(resourceRoot) : path.dirname(source);
  for (const ref of references) {
    try {
      const { filename, identity } = await identifyResource(ref.pathname, source, root);
      let asset = assets.get(identity);
      if (!asset) {
        const bytes = await readFile(filename);
        asset = { filename, bytes, sha256: createHash('sha256').update(bytes).digest('hex'), references: [] };
        assets.set(identity, asset);
      }
      asset.references.push(ref);
    } catch (error) {
      diagnostics.push({ file, line: ref.line, column: ref.column, severity: 'error',
        ...resourceError(error, ref.pathname) });
    }
  }
  for (const asset of assets.values()) embed(asset, file, diagnostics);
  return { diagnostics, assets, files: Array.from(assets.values(), asset => asset.filename) };
}
