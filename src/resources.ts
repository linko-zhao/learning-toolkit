import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import type { DirectoryOutput } from './directory.js';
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
export type Asset = {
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

function validate(asset: Asset, file: string, diagnostics: Diagnostic[]) {
  const mime = asset.references.some(ref => ref.kind === 'image') ? imageType(asset.bytes) : undefined;
  for (const { pathname, fragment, kind, line, column } of asset.references) {
    if (kind === 'link' && fragment) {
      diagnostics.push({ file, line, column, code: 'ATTACHMENT_FRAGMENT', severity: 'warning',
        message: '附件不支持跨页跳转，将下载完整文件：' + pathname });
    } else if (kind === 'image' && !mime) {
      diagnostics.push({ file, line, column, code: 'INVALID_IMAGE', severity: 'error',
        message: '图片格式不支持或 SVG 不安全：' + pathname });
    }
  }
  return mime;
}

// One URL per use (image or download), retaining each alias's download name and fragment.
function setReferences(asset: Asset, mime: string | undefined, directory?: DirectoryOutput) {
  const encoded = !directory || asset.references.some(ref => ref.kind === 'link')
    ? asset.bytes.toString('base64') : undefined;
  let fileUrl, src;
  for (const { pathname, fragment, node, kind } of asset.references) {
    const name = path.basename(pathname);
    if (kind === 'link') {
      // Chromium ignores download on file: links. Retain a native, script-free
      // data: download alongside the portable copy in the directory.
      if (directory) {
        fileUrl ??= directory.add('files', name, asset.bytes, asset.sha256);
        node.properties.dataAsset = fileUrl;
      }
      node.properties.download = name;
      node.properties.href = 'data:application/octet-stream;base64,' + encoded;
    } else if (mime) {
      const ext = mime === 'image/svg+xml' ? 'svg' : mime.slice('image/'.length);
      const image = path.parse(name).name + '.' + ext;
      src ??= directory?.add('images', image, asset.bytes, asset.sha256)
        ?? 'data:' + mime + ';base64,' + encoded;
      node.properties.src = src + (fragment === undefined ? '' : '#' + encodeURIComponent(fragment));
    }
  }
}

export async function prepareResources(
  references: References,
  file: string,
  resourceRoot?: string,
  directory?: DirectoryOutput,
) {
  const diagnostics: Diagnostic[] = [];
  const assets = new Map<string, Asset>();
  const aliases = new Set<string>();
  const source = path.resolve(file);
  const root = resourceRoot ? path.resolve(resourceRoot) : path.dirname(source);

  async function load(pathname: string, sourceFile: string) {
    const { filename, identity } = await identifyResource(pathname, sourceFile, root);
    aliases.add(path.resolve(path.dirname(sourceFile), pathname));
    let asset = assets.get(identity);
    if (!asset) {
      const bytes = await readFile(filename);
      asset = { filename, bytes, sha256: createHash('sha256').update(bytes).digest('hex'), references: [] };
      assets.set(identity, asset);
    }
    return asset;
  }

  for (const ref of references) {
    try {
      const asset = await load(ref.pathname, source);
      asset.references.push(ref);
    } catch (error) {
      diagnostics.push({ file, line: ref.line, column: ref.column, severity: 'error',
        ...resourceError(error, ref.pathname) });
    }
  }
  for (const asset of assets.values()) {
    const mime = validate(asset, file, diagnostics);
    setReferences(asset, mime, directory);
  }
  return {
    diagnostics, assets, aliases, load,
    get files() { return Array.from(assets.values(), asset => asset.filename); },
  };
}
