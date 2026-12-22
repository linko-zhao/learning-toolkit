import { DOMParser } from '@xmldom/xmldom';

// Static author images only. Generated diagrams need their own policy.
const svgNamespace = 'http://www.w3.org/2000/svg';
const blockedElements = new Set([
  'script', 'foreignobject', 'iframe', 'object', 'embed', 'html',
  'animate', 'animatemotion', 'animatetransform', 'animatecolor', 'set', 'discard'
]);

function unsafeCss(value: string): boolean {
  // Reject escapes and indirect image sources. Only local paint servers are allowed.
  if (/\\|\/\*|@import\b|(?:image-set|image|src)\s*\(/i.test(value)) return true;
  return /url\s*\((?!\s*(["']?)#[^\s"'()]+\1\s*\))/i.test(value);
}

export function isSafeSvg(text: string): boolean {
  if (/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(text)) return false;

  let invalid = false;
  let root;
  try {
    root = new DOMParser({ onError: () => { invalid = true; } })
      .parseFromString(text, 'image/svg+xml').documentElement;
  } catch {
    return false;
  }
  if (invalid || root?.localName !== 'svg') return false;

  const pending = [root];
  while (pending.length) {
    const element = pending.pop()!;
    if (element.namespaceURI && element.namespaceURI !== svgNamespace) return false;
    const tag = element.localName?.toLowerCase();
    if (!tag || blockedElements.has(tag)) return false;
    if (tag === 'style' && unsafeCss(element.textContent ?? '')) return false;

    for (const attribute of element.attributes) {
      const name = (attribute.localName ?? attribute.name).toLowerCase();
      const value = attribute.value.trim();
      if (name.startsWith('on') || name === 'base') return false;
      if ((name === 'href' || name === 'src') && !/^#\S+$/.test(value)) return false;
      if (unsafeCss(value)) return false;
    }
    for (const child of element.children) pending.push(child);
  }
  return true;
}
