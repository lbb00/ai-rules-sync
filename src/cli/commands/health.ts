import type { Command } from 'commander';
import chalk from 'chalk';
import { checkRepositories } from '../../commands/lifecycle.js';
import { getConfig } from '../../config.js';
import { adapterRegistry } from '../../adapters/index.js';
import { runDoctor } from '../../commands/doctor.js';
import { ExitCode } from '../../errors.js';
import { isJsonMode } from '../../runtime.js';
import { emitCommandError, emitJson, runWithStderrLogs } from '../output.js';
import { exitWithCode } from '../runner.js';
import { formatCheckStatus } from './helpers.js';

export function registerHealthCommands(program: Command): void {
  program
  .command('check')
  .description('Check for repository updates used by current config')
  .option('-g, --global', 'Check repositories from user config')
  .option('-u, --user', 'Alias for --global')
  .option('--no-fetch', 'Skip git fetch before checking')
  .option('--json', 'Output results as JSON')
  .action(async (cmdOptions: { global?: boolean; user?: boolean; fetch?: boolean; json?: boolean }) => {
    const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
    try {
      const opts = program.opts();
      const result = await checkRepositories({
        projectPath: process.cwd(),
        user: Boolean(cmdOptions.global || cmdOptions.user),
        fetch: cmdOptions.fetch,
        target: opts.target
      });

      if (useJson) {
        emitJson({ ok: true, command: 'check', exitCode: ExitCode.SUCCESS, ...result, errors: [] });
        return;
      }

      if (result.total === 0) {
        console.log(chalk.yellow('No repository references found in the selected config.'));
        return;
      }

      console.log(chalk.bold(`Repository check (${result.scope} scope):`));
      for (const entry of result.entries) {
        const name = entry.repoName || entry.repoUrl;
        const counts =
          entry.status === 'update-available' || entry.status === 'ahead' || entry.status === 'diverged'
            ? chalk.gray(` (ahead ${entry.ahead}, behind ${entry.behind})`)
            : '';
        const detail = entry.message ? chalk.gray(` - ${entry.message}`) : '';
        console.log(`  - ${chalk.cyan(name)}: ${formatCheckStatus(entry.status)}${counts}${detail}`);
      }

      const attention = result.entries.filter(entry => entry.status !== 'up-to-date');
      if (result.updateAvailable > 0) {
        console.log(chalk.yellow(`\n${result.updateAvailable} repositories have updates available.`));
      } else if (attention.length > 0) {
        console.log(chalk.yellow(`\n${attention.length} repositories need attention.`));
      } else {
        console.log(chalk.green('\nAll repositories are up-to-date.'));
      }
    } catch (error: any) {
      const code = emitCommandError('check', error, { json: useJson });
      exitWithCode(code);
    }
  });

program
  .command('doctor')
  .description('Verify configured entries have healthy symlinks (read-only)')
  .option('-g, --global', 'Also check user config entries')
  .option('-u, --user', 'Alias for --global')
  .option('--remote', 'Also fetch and verify referenced repositories are recoverable')
  .option('--no-fetch', 'Do not fetch when using --remote')
  .option('--json', 'Output results as JSON')
  .action(async (cmdOptions: { global?: boolean; user?: boolean; remote?: boolean; fetch?: boolean; json?: boolean }) => {
    const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
    try {
      const globalConfig = await getConfig();
      const includeUser = Boolean(cmdOptions.global || cmdOptions.user);
      const result = await runDoctor(adapterRegistry.all(), process.cwd(), globalConfig.repos || {}, { user: includeUser });
      const remote = cmdOptions.remote ? await checkRepositories({
        projectPath: process.cwd(),
        user: includeUser,
        fetch: cmdOptions.fetch,
        target: program.opts().target,
      }) : undefined;

      const remoteProblems = remote?.entries.filter(entry => !['up-to-date', 'update-available'].includes(entry.status)) ?? [];
      const exitCode = result.counts.conflict > 0
        ? ExitCode.CONFLICT
        : (result.counts.missing > 0 || result.counts.stale > 0 || remoteProblems.length > 0)
          ? ExitCode.GENERAL_ERROR
          : ExitCode.SUCCESS;

      const errors = [
        ...result.entries
          .filter(e => e.status !== 'ok')
          .map(e => ({
            code: e.status === 'conflict' ? 'TARGET_CONFLICT' : 'DOCTOR_FAILED',
            message: `${e.tool}/${e.subtype} ${e.alias} (${e.scope}) is ${e.status}`,
            path: e.targetPath,
            entry: e.alias,
          })),
        ...remoteProblems.map(r => ({
          code: 'GIT_ERROR',
          message: `Repository ${r.repoName || r.repoUrl}: ${r.status}${r.message ? ' - ' + r.message : ''}`,
        })),
      ];

      if (useJson) {
        emitJson({
          ok: exitCode === ExitCode.SUCCESS,
          command: 'doctor',
          exitCode,
          ...result,
          ...(remote ? { repositories: remote } : {}),
          errors,
        });
      } else if (result.entries.length === 0) {
        console.log(chalk.yellow('No configured entries found.'));
      } else {
        const problems = result.entries.filter(e => e.status !== 'ok');
        if (problems.length === 0) {
          console.log(chalk.green(`All ${result.entries.length} entries are healthy.`));
        } else {
          console.log(chalk.bold(`${problems.length} of ${result.entries.length} entries need attention:\n`));
          for (const entry of problems) {
            const label =
              entry.status === 'missing' ? chalk.yellow('missing ') :
              entry.status === 'conflict' ? chalk.red('conflict') :
              chalk.yellow('stale   ');
            const scope = entry.scope === 'user' ? ' (user)' : '';
            console.log(`  ${label}  ${entry.tool}/${entry.subtype} ${entry.alias}${scope} -> ${entry.targetPath}`);
          }
          console.log(chalk.gray('\nmissing: run "ais install" (or "ais install -g" for user entries) to relink.'));
          console.log(chalk.gray('conflict: a real file/dir sits where a symlink should be — resolve manually before installing.'));
          console.log(chalk.gray('stale: the symlink points to something other than the current repo source, or the source repo isn\'t available to verify.'));
        }
      }

      if (remote && !useJson) {
        console.log(chalk.bold('\nRepository recoverability:'));
        for (const entry of remote.entries) {
          console.log(`  - ${entry.repoName || entry.repoUrl}: ${formatCheckStatus(entry.status)}${entry.message ? ` - ${entry.message}` : ''}`);
        }
      }

      if (exitCode !== ExitCode.SUCCESS) {
        exitWithCode(exitCode);
      }
    } catch (error: any) {
      const code = emitCommandError('doctor', error, { json: useJson });
      exitWithCode(code);
    }
  });

}
