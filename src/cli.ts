#!/usr/bin/env node
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const usage = 'Usage: learning-toolkit --help | --version';

if (args.length === 1 && args[0] === '--version') {
  const manifest = new URL('../package.json', import.meta.url);
  const { version } = JSON.parse(readFileSync(manifest, 'utf8')) as { version: string };
  console.log(version);
} else if (args.length === 1 && args[0] === '--help') {
  console.log(usage);
  console.log('Development build. Markdown conversion is not available yet.');
} else {
  console.error(usage);
  process.exitCode = 2;
}
