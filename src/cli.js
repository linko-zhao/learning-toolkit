import { validate } from './validate.js';
import { install, verifyInstalled } from './install.js';

function usage(message) {
  return { diagnostics: [{ code: 'CLI_USAGE', severity: 'error', file: '<cli>', message, hint: 'Use validate --profile <project-root> --lesson <path> [--format json] or install --package <package-root> --project <project-root> [--format json].' }] };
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
    } else {
      output = usage('Expected the validate, install or verify command.');
      status = 2;
    }
    if (!status) status = output.diagnostics.some(({ severity }) => severity === 'error') ? 1 : 0;
  } catch (error) {
    if (error instanceof CliUsage) {
      output = usage(error.message);
    } else {
      output = { diagnostics: [{ code: args[0] === 'validate' ? 'VALIDATOR_ENVIRONMENT' : 'INSTALLER_ENVIRONMENT', severity: 'error', file: '<environment>', message: error.message, hint: 'Check the Node.js version, paths and file permissions.' }] };
    }
    status = 2;
  }
  process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
  return status;
}
