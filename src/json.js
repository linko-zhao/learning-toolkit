import { findNodeAtLocation, parseTree } from 'jsonc-parser';

export class JsonInputError extends Error {
  constructor(code, message, line, column) {
    super(message);
    this.code = code;
    this.line = line;
    this.column = column;
  }
}

export function parseJson(text, file = 'JSON input') {
  const errors = [];
  const tree = parseTree(text, errors, { allowTrailingComma: false, disallowComments: true });
  if (errors.length || !tree) {
    const error = errors[0];
    const position = positionAt(text, error?.offset ?? 0);
    throw new JsonInputError('JSON_INVALID', `Invalid JSON in ${file}`, position.line, position.column);
  }
  function visit(node) {
    if (node.type === 'object') {
      const keys = new Set();
      for (const property of node.children ?? []) {
        const key = property.children[0].value;
        if (keys.has(key)) {
          const position = positionAt(text, property.children[0].offset);
          throw new JsonInputError('JSON_DUPLICATE_KEY', `Duplicate JSON key: ${key}`, position.line, position.column);
        }
        keys.add(key);
      }
    }
    for (const child of node.children ?? []) visit(child);
  }
  visit(tree);
  return { value: JSON.parse(text), tree };
}

export function decodeUtf8(buffer) {
  return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
}

export function positionAt(text, offset) {
  const before = text.slice(0, offset);
  const lines = before.split('\n');
  return { line: lines.length, column: [...lines.at(-1)].length + 1 };
}

export function schemaPosition(text, tree, instancePath) {
  const segments = instancePath.split('/').slice(1).map((part) => part.replaceAll('~1', '/').replaceAll('~0', '~'));
  const node = findNodeAtLocation(tree, segments);
  return positionAt(text, node?.offset ?? 0);
}
