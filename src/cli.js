import { validate } from './validate.js';

function usage(message) {
  return { diagnostics: [{ code: 'CLI_USAGE', severity: 'error', file: '<cli>', message, hint: 'Use validate --profile <project-root> --lesson <path> [--format json].' }] };
}

export async function runCli(args) {
  let status = 0;
  let output;
  try {
    if (args[0] !== 'validate') {
      output = usage('Expected the validate command.');
      status = 2;
    } else {
      const options = {};
      for (let index = 1; index < args.length; index += 2) {
        const flag = args[index];
        if (!['--profile', '--lesson', '--format'].includes(flag) || !args[index + 1]) {
          output = usage(`Invalid argument: ${flag}`);
          status = 2;
          break;
        }
        options[flag.slice(2)] = args[index + 1];
      }
      if (!output && (!options.profile || !options.lesson || (options.format && options.format !== 'json'))) {
        output = usage('Required: --profile and --lesson; optional format must be json.');
        status = 2;
      }
      if (!output) {
        const result = await validate({ profile: options.profile, lesson: options.lesson });
        output = result;
        status = result.diagnostics.some(({ severity }) => severity === 'error') ? 1 : 0;
      }
    }
  } catch (error) {
    output = { diagnostics: [{ code: 'VALIDATOR_ENVIRONMENT', severity: 'error', file: '<environment>', message: error.message, hint: 'Check the Node.js version, paths and file permissions.' }] };
    status = 2;
  }
  process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
  return status;
}
