import type { Command } from 'commander';
import chalk from 'chalk';
import type { VersionInfo } from '../../commands/version.js';
import { CliError, ExitCode } from '../../errors.js';
import { isJsonMode } from '../../runtime.js';
import { emitCommandError, emitJson } from '../output.js';
import { buildCliSchema, buildConfigSchema, type ConfigSchemaKind } from '../schema.js';
import { installBundledSkill, readBundledSkill } from '../skill.js';
import { exitWithCode } from '../runner.js';

export function registerIntrospectionCommands(program: Command, versionInfo: VersionInfo): void {
const schemaCmd = program
  .command('schema [command...]')
  .description('Output machine-readable JSON schema for CLI commands and options')
  .option('--json', 'Output as JSON (default)')
  .action((commandParts: string[] | undefined) => {
    const schema = buildCliSchema(program, versionInfo.projectVersion, commandParts && commandParts.length > 0 ? commandParts : undefined);
    if (schema.ok === false) {
      const code = emitCommandError('schema', new CliError(String(schema.error), {
        code: 'INVALID_USAGE',
        exitCode: ExitCode.INVALID_USAGE,
        hint: 'Run "ais schema" without arguments to list all commands.',
        next: ['ais schema'],
      }), { json: true });
      exitWithCode(code);
    }
    emitJson(schema);
  });

schemaCmd
  .command('config [kind]')
  .description('Output JSON Schema (Draft 2020-12) for AIS config files: project, user, global, repo')
  .option('--json', 'Output as JSON (default)')
  .action((kind?: string) => {
    const validKinds: ConfigSchemaKind[] = ['project', 'user', 'global', 'repo'];
    if (kind && !validKinds.includes(kind as ConfigSchemaKind)) {
      const code = emitCommandError('schema.config', new CliError(`Unknown config schema kind "${kind}". Expected one of: ${validKinds.join(', ')}.`, {
        code: 'INVALID_USAGE',
        exitCode: ExitCode.INVALID_USAGE,
        next: ['ais schema config project'],
      }), { json: true });
      exitWithCode(code);
    }
    emitJson(buildConfigSchema(kind as ConfigSchemaKind | undefined));
  });

// ============ Agent SKILL.md command ============
program
  .command('skill')
  .description('Output or install the bundled SKILL.md for AI coding agents')
  .option('--install <dir>', 'Install SKILL.md into the specified directory (idempotent)')
  .option('--dry-run', 'Preview installation without writing files')
  .option('--json', 'Output result as JSON')
  .action(async (cmdOptions: { install?: string; dryRun?: boolean; json?: boolean }) => {
    const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
    try {
      if (cmdOptions.install) {
        const res = await installBundledSkill(cmdOptions.install, { dryRun: cmdOptions.dryRun });
        if (useJson) {
          emitJson({
            ok: true,
            command: 'skill',
            exitCode: ExitCode.SUCCESS,
            ...res,
            actions: [{
              op: 'write-config',
              targetPath: res.targetPath,
              status: res.changed ? (res.dryRun ? 'will-do' : 'done') : 'noop',
              ...(res.changed ? {} : { reason: 'already-up-to-date' }),
            }],
            errors: [],
          });
        } else {
          const prefix = res.dryRun ? '[DRY RUN] ' : '';
          console.log(res.changed
            ? chalk.green(`${prefix}${res.dryRun ? 'Would install' : 'Installed'} SKILL.md to ${res.targetPath}`)
            : chalk.gray(`${prefix}SKILL.md at ${res.targetPath} is already up-to-date.`));
        }
        return;
      }

      const skill = await readBundledSkill();
      if (useJson) {
        emitJson({
          ok: true,
          command: 'skill',
          exitCode: ExitCode.SUCCESS,
          path: skill.path,
          content: skill.content,
          errors: [],
        });
      } else {
        process.stdout.write(skill.content);
      }
    } catch (error: any) {
      const code = emitCommandError('skill', error, { json: useJson });
      exitWithCode(code);
    }
  });

}
