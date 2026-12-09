import { constants } from 'node:fs';
import { createHash } from 'node:crypto';
import { open, realpath } from 'node:fs/promises';
import { parseFragment } from 'parse5';
import { decodeUtf8 } from './json.js';
import { parseMarkdown } from './markdown.js';
import { realpathInside } from './paths.js';

const maxBytes = 5 * 1024 * 1024;
const blocks = /^(?:p|h[1-6])$/;
const inline = new Map([['em', '*'], ['i', '*'], ['strong', '**'], ['b', '**']]);
const htmlNamespace = 'http://www.w3.org/1999/xhtml';

function text(value) {
  return value.replace(/[\t\n\f\r ]+/g, ' ').replace(/[!-/:-@\[-`{-~]/g, '\\$&');
}

function inlineMarkdown(node) {
  if (node.nodeName === '#text') return text(node.value);
  const mark = inline.get(node.tagName);
  if (!mark || !plain(node)) return null;
  // Nested/punctuation-delimited emphasis needs semantic review, not guessed Markdown.
  if (node.childNodes.some((child) => child.nodeName !== '#text')) return null;
  const value = text(node.childNodes.map((child) => child.value).join(''));
  return /^[\p{L}\p{N}](?:[\p{L}\p{N} ]*[\p{L}\p{N}])?$/u.test(value) ? `${mark}${value}${mark}` : null;
}

function plain(node) {
  return node.namespaceURI === htmlNamespace && node.attrs.length === 0 && node.sourceCodeLocation?.endTag;
}

function coversBody(node, source) {
  const { startTag, endTag } = node.sourceCodeLocation;
  let offset = startTag.endOffset;
  for (const child of node.childNodes) {
    const location = child.sourceCodeLocation;
    if (!location || location.startOffset !== offset) return false;
    if (child.nodeName === '#text' && source.slice(offset, location.endOffset).includes('<')) return false;
    if (child.tagName && (!plain(child) || !coversBody(child, source))) return false;
    offset = location.endOffset;
  }
  return offset === endTag.startOffset;
}

function childrenMarkdown(node) {
  let result = '';
  for (const [index, child] of node.childNodes.entries()) {
    const markdown = inlineMarkdown(child);
    if (markdown === null) return null;
    if (child.tagName && ((index > 0 && !result.endsWith(' ')) ||
      (index + 1 < node.childNodes.length && !/^[\t\n\f\r ]/.test(node.childNodes[index + 1].value ?? '')))) return null;
    result += markdown;
  }
  return result;
}

function hasParseError(errors, { startOffset, endOffset }) {
  let low = 0;
  let high = errors.length;
  while (low < high) {
    const mid = low + Math.floor((high - low) / 2);
    if (errors[mid] < startOffset) low = mid + 1;
    else high = mid;
  }
  return errors[low] < endOffset;
}

export async function migrateHtml(root, file) {
  const target = /[\\:%\0]/.test(file) ? null : await realpathInside(await realpath(root), file);
  if (!target) return { diagnostics: [blocked(file, 'HTML path must stay within the authorized input root.')] };
  const handle = await open(target, constants.O_RDONLY | constants.O_NONBLOCK);
  let bytes;
  try {
    const stat = await handle.stat();
    if (!stat.isFile()) return { diagnostics: [blocked(file, 'Expected a regular HTML file.')] };
    if (stat.size > maxBytes) return { diagnostics: [blocked(file, 'HTML exceeds 5 MiB.')] };
    bytes = Buffer.allocUnsafe(stat.size + 1);
    let length = 0;
    while (length < bytes.length) {
      const { bytesRead } = await handle.read(bytes, length, bytes.length - length);
      if (!bytesRead) break;
      length += bytesRead;
    }
    bytes = bytes.subarray(0, length);
    if (length !== stat.size) return { diagnostics: [blocked(file, 'HTML size changed while reading.')] };
  } finally {
    await handle.close();
  }
  let source;
  try {
    source = decodeUtf8(bytes);
  } catch {
    return { diagnostics: [blocked(file, 'Expected UTF-8 HTML.')] };
  }
  const diagnostics = [];
  const fragments = [];
  const errors = [];
  const tree = parseFragment(source, {
    sourceCodeLocationInfo: true,
    onParseError: ({ code, startOffset, startLine, startCol }) => {
      errors.push(startOffset);
      diagnostics.push(blocked(file, code, startLine, startCol));
    }
  });
  errors.sort((a, b) => a - b);
  let offset = 0;
  let line = 1;
  let column = 1;
  for (const node of tree.childNodes) {
    const location = node.sourceCodeLocation;
    const contiguous = location?.startOffset === offset;
    if (!contiguous) diagnostics.push(blocked(file, 'HTML parser repaired or skipped source; inspect the original bytes.', line, column));
    if (location) {
      offset = location.endOffset;
      line = location.endLine;
      column = location.endCol;
    }
    if (node.nodeName === '#text' && location && /^[\t\n\f\r ]*$/.test(source.slice(location.startOffset, offset))) continue;
    const body = blocks.test(node.tagName) && plain(node) && !hasParseError(errors, location)
      ? childrenMarkdown(node) : null;
    const markdown = body?.replace(/^ | $/g, '');
    if (markdown && coversBody(node, source)) {
      const prefix = node.tagName === 'p' ? '' : `${'#'.repeat(Number(node.tagName[1]))} `;
      const fragment = prefix + markdown;
      const parsed = parseMarkdown(fragment).children;
      if (parsed.length === 1 && parsed[0].type === (prefix ? 'heading' : 'paragraph') &&
          parsed[0].children.every(({ type }) => ['text', 'emphasis', 'strong'].includes(type))) {
        fragments.push({ line: location.startLine, column: location.startCol, markdown: fragment });
      } else {
        diagnostics.push(blocked(file, 'Markdown adds unsupported semantics to this fragment.', location.startLine, location.startCol));
      }
    } else {
      diagnostics.push(blocked(file, `No safe format conversion for ${node.nodeName}; account for this region in the migration map.`, location?.startLine, location?.startCol));
    }
  }
  if (offset !== source.length || !fragments.length) diagnostics.push(blocked(file, 'No complete conversion coverage; inspect the original bytes.', line, column));
  return { sha256: createHash('sha256').update(bytes).digest('hex'), fragments, diagnostics };
}

function blocked(file, message, line, column) {
  return { code: 'HTML_MIGRATION_BLOCKED', severity: 'error', file, line, column, message };
}
