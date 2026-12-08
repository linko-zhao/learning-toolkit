export function diagnostic(code, file, message, options = {}) {
  return {
    code,
    severity: options.severity ?? 'error',
    file,
    ...(options.line === undefined ? {} : { line: options.line, column: options.column }),
    message,
    hint: options.hint ?? 'Correct the reported input and validate again.'
  };
}

export function fromExisting({ code, path: file, message }) {
  return diagnostic(code, file, message);
}

export function sortDiagnostics(diagnostics) {
  const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  return diagnostics.sort((a, b) =>
    compare(a.file, b.file) ||
    (a.line ?? 0) - (b.line ?? 0) ||
    (a.column ?? 0) - (b.column ?? 0) ||
    compare(a.code, b.code) ||
    compare(a.message, b.message)
  );
}
