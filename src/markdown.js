import path from 'node:path';
import { readFile, stat } from 'node:fs/promises';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { realpathInside } from './paths.js';
import { isSafeSvg } from './resources.js';
import { diagnostic } from './diagnostics.js';

const parser = unified().use(remarkParse).use(remarkGfm, { singleTilde: false });
const anchorPattern = /^<a id="([a-z0-9]+(?:-[a-z0-9]+)*)"><\/a>$/;

export function parseMarkdown(value) {
  return parser.parse(value);
}

function text(node) {
  return node.value ?? node.children?.map(text).join('') ?? '';
}

function position(node) {
  return { line: node.position?.start.line, column: node.position?.start.column };
}

function relative(root, target) {
  return path.relative(root, target).split(path.sep).join('/');
}

function anchorFromParagraph(node) {
  if (node?.type !== 'paragraph' || node.children.some(({ type }) => type !== 'html')) return null;
  return anchorPattern.exec(node.children.map(({ value }) => value).join(''));
}

export async function validateMarkdown({ root, metadata, metadataPath, bodyPath, bodyText, file }) {
  const diagnostics = [];
  const tree = parseMarkdown(bodyText);
  const definitions = new Map();
  const targets = [];
  const htmlNodes = [];
  const anchors = [];
  const stack = [{ node: tree, depth: 0 }];
  while (stack.length) {
    const { node, depth } = stack.pop();
    if (depth > 100) {
      diagnostics.push(diagnostic('MARKDOWN_DEPTH_EXCEEDED', file, 'Markdown nesting exceeds 100 levels.', position(node)));
      continue;
    }
    if (node.type === 'definition') definitions.set(node.identifier, node);
    if (node.type === 'html') htmlNodes.push(node);
    if (['link', 'image'].includes(node.type)) targets.push({ node, url: node.url });
    if (['linkReference', 'imageReference'].includes(node.type)) targets.push({ node, reference: node.identifier });
    for (const child of node.children ?? []) stack.push({ node: child, depth: depth + 1 });
  }
  for (const target of targets) {
    target.definition = definitions.get(target.reference);
    target.url ??= target.definition?.url;
    if (target.url === undefined) {
      diagnostics.push(diagnostic('MARKDOWN_DEFINITION_MISSING', file, `Missing link definition: ${target.reference}`, position(target.node)));
    }
  }

  const allowedHtml = new Set();
  for (let index = 0; index < tree.children.length; index++) {
    const node = tree.children[index];
    const isAnchorParagraph = node.type === 'paragraph' && node.children.every(({ type }) => type === 'html');
    if (node.type !== 'html' && !isAnchorParagraph) continue;
    const value = isAnchorParagraph ? node.children.map(({ value }) => value).join('') : node.value;
    const match = isAnchorParagraph ? anchorFromParagraph(node) : anchorPattern.exec(value);
    if (match) {
      anchors.push({ id: match[1], node, heading: tree.children[index + 1] });
      for (const html of isAnchorParagraph ? node.children : [node]) allowedHtml.add(html);
    }
  }
  for (const node of htmlNodes) {
    if (!allowedHtml.has(node)) {
      diagnostics.push(diagnostic('MARKDOWN_HTML_FORBIDDEN', file, 'Only a standalone <a id="…"></a> section anchor is allowed.', position(node)));
    }
  }
  const expected = metadata.sections;
  const mapped = anchors.map(({ id, heading }) => ({
    id,
    heading: heading?.type === 'heading' && heading.depth === 2 ? text(heading) : undefined,
    node: heading
  }));
  const invalidAnchor = anchors.find(({ node, heading }) => heading?.position.start.line !== node.position.end.line + 1 || heading.depth !== 2);
  if (invalidAnchor) {
    diagnostics.push(diagnostic('SECTION_ANCHOR_INVALID', file, 'A section anchor must immediately precede a level-two heading.', position(invalidAnchor.node)));
  }
  const length = Math.max(expected.length, mapped.length);
  for (let index = 0; index < length; index++) {
    if (expected[index]?.id !== mapped[index]?.id || expected[index]?.heading !== mapped[index]?.heading) {
      diagnostics.push(diagnostic(
        'SECTION_MAPPING_MISMATCH', file,
        `Section ${index + 1} must match the declared ID and heading.`,
        position(mapped[index]?.node ?? anchors[index]?.node ?? tree)
      ));
    }
  }
  const seen = new Set();
  for (const anchor of anchors) {
    if (seen.has(anchor.id)) diagnostics.push(diagnostic('SECTION_ID_DUPLICATE', file, `Duplicate section ID: ${anchor.id}`, position(anchor.node)));
    seen.add(anchor.id);
  }
  const sectionIds = new Set(expected.map(({ id }) => id));
  for (const id of metadata.acceptance) {
    const section = expected.find((item) => item.id === id);
    if (!section || section.kind !== 'acceptance') {
      diagnostics.push(diagnostic('ACCEPTANCE_SECTION_INVALID', relative(root, metadataPath), `Acceptance must reference a section of kind acceptance: ${id}`));
    }
  }

  for (const target of targets) {
    if (target.url === undefined) continue;
    const url = target.url;
    if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(url)) {
      if (!url.startsWith('https://') || target.node.type.startsWith('image')) {
        diagnostics.push(diagnostic('MARKDOWN_URL_FORBIDDEN', file, `Forbidden or non-local Markdown target: ${url}`, position(target.node)));
      }
      continue;
    }
    if (url.startsWith('//')) {
      diagnostics.push(diagnostic('MARKDOWN_URL_FORBIDDEN', file, 'Protocol-relative URLs are not allowed.', position(target.node)));
      continue;
    }
    const [pathname, anchor] = url.split('#', 2);
    if (anchor && !pathname) {
      if (!sectionIds.has(anchor)) diagnostics.push(diagnostic('REFERENCE_ANCHOR_MISSING', file, `Unknown section anchor: ${anchor}`, position(target.node)));
      continue;
    }
    let decoded;
    try {
      decoded = decodeURIComponent(pathname);
    } catch {
      diagnostics.push(diagnostic('PATH_INVALID_ENCODING', file, `Invalid encoded path: ${pathname}`, position(target.node)));
      continue;
    }
    if (/^(?:[A-Za-z]:|[\\/])/.test(decoded) || decoded.includes('\0')) {
      diagnostics.push(diagnostic('PATH_OUTSIDE_ROOT', file, `Unsafe Markdown path: ${pathname}`, position(target.node)));
      continue;
    }
    const reference = relative(root, path.resolve(path.dirname(bodyPath), decoded));
    let resolved;
    try {
      resolved = await realpathInside(root, reference);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    if (!resolved) {
      diagnostics.push(diagnostic('RESOURCE_MISSING', file, `Local Markdown target does not exist: ${pathname}`, position(target.node)));
      continue;
    }
    if (path.extname(resolved).toLowerCase() === '.svg') {
      if ((await stat(resolved)).size > 20 * 1024 * 1024) {
        diagnostics.push(diagnostic('RESOURCE_TOO_LARGE', relative(root, resolved), 'Referenced SVG exceeds 20 MiB.', position(target.node)));
      } else if (!isSafeSvg(await readFile(resolved, 'utf8'))) {
        diagnostics.push(diagnostic('SVG_UNSAFE', relative(root, resolved), 'Referenced SVG fails the parsed security policy.', position(target.node)));
      }
    }
    if (anchor && relative(root, resolved) === file && !sectionIds.has(anchor)) {
      diagnostics.push(diagnostic('REFERENCE_ANCHOR_MISSING', file, `Unknown section anchor: ${anchor}`, position(target.node)));
    } else if (anchor && path.extname(resolved).toLowerCase() === '.md') {
      if ((await stat(resolved)).size > 5 * 1024 * 1024) {
        diagnostics.push(diagnostic('BODY_TOO_LARGE', relative(root, resolved), 'Referenced Markdown exceeds 5 MiB.', position(target.node)));
        continue;
      }
      const linkedText = await readFile(resolved, 'utf8');
      const linkedTree = parser.parse(linkedText);
      const linkedIds = new Set();
      linkedTree.children.forEach((node, index) => {
        const match = anchorFromParagraph(node);
        const heading = linkedTree.children[index + 1];
        if (match && heading?.type === 'heading' && heading.depth === 2 && heading.position.start.line === node.position.end.line + 1) linkedIds.add(match[1]);
      });
      if (!linkedIds.has(anchor)) diagnostics.push(diagnostic('REFERENCE_ANCHOR_MISSING', file, `Unknown section anchor: ${anchor}`, position(target.node)));
    }
  }
  return { diagnostics, tree, targets };
}
