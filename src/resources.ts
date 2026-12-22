import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Diagnostic } from './diagnostics.js';
import type { convertMarkdown } from './markdown.js';
import { resolveResource } from './paths.js';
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

// Links stay relative to the opened path (including symlinked parents) until attachment packaging.
function linkUrl(directory: string, filename: string) {
  const relative = path.relative(directory, filename);
  return path.isAbsolute(relative) ? pathToFileURL(filename).href :
    relative.split(path.sep).map(encodeURIComponent).join('/');
}

export async function prepareResources(
  references: ReturnType<typeof convertMarkdown>['resources'],
  file: string,
  destination: string,
) {
  const diagnostics: Diagnostic[] = [];
  const files = new Set<string>();
  const images = new Map<string, string>();
  for (const { pathname, fragment, node, kind, line, column } of references) {
    const suffix = fragment === undefined ? '' : '#' + encodeURIComponent(fragment);
    try {
      const filename = await resolveResource(pathname, path.resolve(file));
      files.add(filename);
      if (kind === 'link') {
        node.properties.href = linkUrl(path.dirname(destination), filename) + suffix;
        continue;
      }
      let url = images.get(filename);
      if (!url) {
        const bytes = await readFile(filename);
        const type = imageType(bytes);
        if (!type) {
          diagnostics.push({ file, line, column, code: 'INVALID_IMAGE', severity: 'error',
            message: '图片格式不支持或 SVG 不安全：' + pathname });
          continue;
        }
        url = `data:${type};base64,${bytes.toString('base64')}`;
        images.set(filename, url);
      }
      node.properties.src = url + suffix;
    } catch {
      diagnostics.push({ file, line, column, code: 'INVALID_RESOURCE', severity: 'error',
        message: '本地资源不存在、越界或路径无效：' + pathname });
    }
  }
  return { diagnostics, files };
}
