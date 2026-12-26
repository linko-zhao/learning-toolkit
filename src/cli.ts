#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { ldsVersion } from './lds.js';
import { preview, type Options, type Result } from './preview.js';

const args = process.argv.slice(2);
const usage = `Usage: learning-toolkit --help | --version
       learning-toolkit build <input> [-o|--output <path>] [--mode single|directory] [--render <config>] [--resource-root <dir>] [--json]
       learning-toolkit check <input> [--mode single|directory] [--render <config>] [--resource-root <dir>] [--json]`;

function parse([command, file, ...flags]: string[]): Options | undefined {
  if ((command !== 'build' && command !== 'check') || !file || file.startsWith('-')) return;
  const options: Options = { command, file };
  let json = false;
  while (flags.length) {
    const flag = flags.shift();
    if (flag === '--json' && !json) json = true;
    else if (flag === '--mode' && !options.mode) {
      const mode = flags.shift();
      if (mode !== 'single' && mode !== 'directory') return;
      options.mode = mode;
    } else if (flag === '--render' || flag === '--resource-root') {
      const key = flag === '--render' ? 'render' : 'resourceRoot';
      const value = flags.shift();
      if (options[key] || !value || value.startsWith('-')) return;
      options[key] = value;
    } else if ((flag === '-o' || flag === '--output') && command === 'build' && !options.output) {
      const output = flags.shift();
      if (!output || output.startsWith('-')) return;
      options.output = output;
    } else return;
  }
  if (command === 'build' && options.mode === 'directory' && !options.output) return;
  return options;
}

function report({ exit, diagnostics, output, bytes }: Result) {
  process.exitCode = exit;
  if (args.includes('--json')) {
    console.log(JSON.stringify({ success: exit === 0, diagnostics, output, bytes }));
    return;
  }
  for (const item of diagnostics) {
    const location = item.line ? item.line + ':' + item.column : item.target;
    console.error(`${item.file}:${location} ${item.severity} ${item.code} ${item.message}`);
  }
  if (!exit) console.log((output ?? 'OK') + ' (' + bytes + ' bytes)');
}

function toolkitVersion(): string {
  const manifest = new URL('../package.json', import.meta.url);
  const { version } = JSON.parse(readFileSync(manifest, 'utf8')) as { version: string };
  return version;
}

if (args.length === 1 && args[0] === '--version') {
  console.log(toolkitVersion());
} else if (args.length === 1 && args[0] === '--help') {
  console.log(usage);
  console.log(`Learning Toolkit ${toolkitVersion()} · LDS ${ldsVersion}`);
  console.log('Directory builds require -o. Only use trusted local workbench scripts.');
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
