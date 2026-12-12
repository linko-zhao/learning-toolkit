import { validate } from './validate.js';
import { install, verifyInstalled } from './install.js';
import { migrateHtml } from './migrate-html.js';

function usage(message) {
  return { diagnostics: [{ code: 'CLI_USAGE', severity: 'error', file: '<cli>', message, hint: 'Use validate, install, verify, migrate-html, lesson-run or lesson-approve; see README.md for arguments.' }] };
}

class CliUsage extends Error {}

function parseOptions(args, allowed) {
  const options = {};
  for (let index = 0; index < args.length; index += 2) {
    const flag = args[index];
    if (!allowed.includes(flag) || !args[index + 1]) throw new CliUsage(`Invalid argument: ${flag}`);
    options[flag.slice(2)] = args[index + 1];
  }
  if (options.format && options.format !== 'json') throw new CliUsage('Optional format must be json.');
  return options;
}

export async function runCli(args) {
  let status = 0;
  let output;
  try {
    if (args[0] === 'install') {
      const options = parseOptions(args.slice(1), ['--package', '--project', '--format']);
      if (!options.package || !options.project) throw new CliUsage('Required: --package and --project.');
      output = await install({ packageRoot: options.package, project: options.project });
    } else if (args[0] === 'verify') {
      const options = parseOptions(args.slice(1), ['--project', '--format']);
      if (!options.project) throw new CliUsage('Required: --project.');
      output = await verifyInstalled({ project: options.project });
    } else if (args[0] === 'validate') {
      const options = parseOptions(args.slice(1), ['--profile', '--lesson', '--format']);
      if (!options.profile || !options.lesson) throw new CliUsage('Required: --profile and --lesson.');
      const result = await validate({ profile: options.profile, lesson: options.lesson });
      output = result;
    } else if (args[0] === 'migrate-html') {
      const options = parseOptions(args.slice(1), ['--root', '--input', '--format']);
      if (!options.root || !options.input) throw new CliUsage('Required: --root and --input.');
      output = await migrateHtml(options.root, options.input);
    } else if (args[0] === 'lesson-run') {
      if (args.length === 2 && args[1] === '--help') {
        process.stdout.write('Usage: lesson-run --project <root> --plan <json> --output <new-directory> [--mode standard|strict] [--format json]\n' +
          'Version 2 plans default to Standard. Version 1 plans always use Strict (macOS sandbox-exec).\n' +
          'See spec/lesson-workflow-v1.md for pins, worker receipts and permission boundaries.\n');
        return 0;
      }
      const options = parseOptions(args.slice(1), ['--project', '--plan', '--output', '--mode', '--format']);
      if (!options.project || !options.plan || !options.output) throw new CliUsage('Required: --project, --plan and --output.');
      output = await (await import('./lesson-workflow.js')).runLesson(options);
    } else if (args[0] === 'lesson-approve') {
      const options = parseOptions(args.slice(1), ['--run', '--expect', '--approver', '--format']);
      if (!options.run || !options.expect || !options.approver?.trim()) throw new CliUsage('Required: --run, --expect and --approver.');
      output = await (await import('./lesson-workflow.js')).approveLesson(options);
    } else {
      output = usage('Expected validate, install, verify, migrate-html, lesson-run or lesson-approve.');
      status = 2;
    }
    if (!status) status = output.diagnostics.some(({ severity }) => severity === 'error') ? 1 : 0;
  } catch (error) {
    if (error instanceof CliUsage) {
      output = usage(error.message);
    } else {
      const code = { validate: 'VALIDATOR_ENVIRONMENT', 'migrate-html': 'MIGRATION_ENVIRONMENT', 'lesson-run': 'WORKFLOW_ENVIRONMENT', 'lesson-approve': 'WORKFLOW_ENVIRONMENT' }[args[0]] ?? 'INSTALLER_ENVIRONMENT';
      output = { diagnostics: [{ code, severity: 'error', file: '<environment>', message: error.message, hint: 'Check the Node.js version, paths and file permissions.' }] };
    }
    status = 2;
  }
  process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
  return status;
}
