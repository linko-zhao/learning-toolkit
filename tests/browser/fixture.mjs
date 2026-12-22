import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../../dist/cli.js', import.meta.url));
const fixture = new URL('../fixtures/gate-a/', import.meta.url);

export function buildFixture(work, smoke) {
  const source = join(work, 'source');
  cpSync(fixture, source, { recursive: true });
  execFileSync(process.execPath, [cli, 'build', 'lesson.md', '--output', 'out.html'],
    { cwd: source, timeout: 30_000 });
  const built = join(source, 'out.html');
  if (smoke) return built;

  const destination = join(work, '移动 后');
  mkdirSync(destination);
  const moved = join(destination, '新名称.html');
  renameSync(built, moved);
  // An absolute file URL must not be able to load the original resource.
  rmSync(source, { recursive: true });
  return moved;
}
