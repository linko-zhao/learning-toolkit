type Location =
  | { line: number; column?: number; target?: string }
  | { line?: never; column?: never; target: string };

export type Diagnostic = Location & {
  file: string;
  code: string;
  severity: 'error' | 'warning';
  message: string;
  hint?: string;
};

// Avoid host-specific locale collation in build and check reports.
function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function sortDiagnostics(items: readonly Diagnostic[]): Diagnostic[] {
  return [...items].sort((a, b) =>
    compare(a.file, b.file) ||
    (a.line ?? 0) - (b.line ?? 0) ||
    (a.column ?? 0) - (b.column ?? 0) ||
    compare(a.target ?? '', b.target ?? '') ||
    compare(a.code, b.code) ||
    compare(a.message, b.message) ||
    compare(a.severity, b.severity) ||
    compare(a.hint ?? '', b.hint ?? '')
  );
}
