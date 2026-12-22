import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isSafeSvg } from '../dist/svg.js';

const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">${body}</svg>`;

test('static figures keep labels, local marker references and reused shapes', () => {
  assert.equal(isSafeSvg(svg(`
    <title>两次请求</title>
    <defs><marker id="arrow"><path id="line" d="M0 0L6 3"/></marker></defs>
    <style>path { marker-end: url("#arrow") }</style>
    <path marker-end="url(#arrow)" style="fill: #333"/>
    <use xlink:href="#line"/>
  `)), true);
});

test('malformed XML, non-SVG documents and external XML directives fail closed', () => {
  for (const source of [
    '', '<html/>', '<svg><g></svg>', '<svg xmlns="urn:other"/>',
    '<!DOCTYPE svg [<!ENTITY msg "text">]><svg>&msg;</svg>',
    '<?xml-stylesheet href="theme.css"?><svg/>'
  ]) assert.equal(isSafeSvg(source), false, source);
});

test('rejects active content and indirect or external resource references', () => {
  for (const body of [
    '<g><script/></g>', '<foreignObject/>', '<g onload="run()"/>',
    '<set attributeName="href" to="other.svg"/>',
    '<image href="https://example.org/pic.png"/>', '<use xlink:href="other.svg#shape"/>',
    '<g xml:base="other.svg"><use href="#shape"/></g>',
    '<style>@import "remote.css";</style>', '<style>path{fill:url(&#x6a;avascript:run())}</style>',
    '<path fill="url(#ok) url(https://example.org/file)"/>',
    '<path style="stroke:URL(../paint.svg#id)"/>',
    '<style>g { background: image-set("image.png" 1x) }</style>',
    String.raw`<path style="fill: u\72l(other.svg)"/>`
  ]) assert.equal(isSafeSvg(svg(body)), false, body);
});
