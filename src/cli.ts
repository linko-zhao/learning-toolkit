#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { preview, type Options, type Result } from './preview.js';

const args = process.argv.slice(2);
const usage = `Usage: learning-toolkit --help | --version
       learning-toolkit build <input> [-o|--output <file>] [--json]
       learning-toolkit check <input> [--json]`;

function parse([command, file, ...flags]: string[]): Options | undefined {
  if ((command !== 'build' && command !== 'check') || !file || file.startsWith('-')) return;
  const options: Options = { command, file };
  let json = false;
  while (flags.length) {
    const flag = flags.shift();
    if (flag === '--json' && !json) json = true;
    else if ((flag === '-o' || flag === '--output') && command === 'build' && !options.output) {
      const output = flags.shift();
      if (!output || output.startsWith('-')) return;
      options.output = output;
    } else return;
  }
  return options;
}

function report({ exit, diagnostics, output }: Result) {
  process.exitCode = exit;
  if (args.includes('--json')) {
    console.log(JSON.stringify({ success: exit === 0, diagnostics, output }));
    return;
  }
  for (const item of diagnostics) {
    const location = item.line ? item.line + ':' + item.column : item.target;
    console.error(`${item.file}:${location} ${item.severity} ${item.code} ${item.message}`);
  }
  if (!exit) console.log(output ?? 'OK');
}

if (args.length === 1 && args[0] === '--version') {
  const manifest = new URL('../package.json', import.meta.url);
  const { version } = JSON.parse(readFileSync(manifest, 'utf8')) as { version: string };
  console.log(version);
} else if (args.length === 1 && args[0] === '--help') {
  console.log(usage);
  console.log('Development preview. Images are embedded. Linked attachments must remain available.');
} else {
  const options = parse(args);
  if (options) report(await preview(options));
  else if (args.includes('--json')) {
    report({ exit: 2, diagnostics: [{ file: '', target: 'arguments', code: 'USAGE', severity: 'error', message: usage }] });
  } else {
    console.error(usage);
    process.exitCode = 2;
  }
}
