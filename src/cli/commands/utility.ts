import type { Command } from 'commander';
import path from 'path';
import fs from 'fs-extra';
import { getConfig } from '../../config.js';
import { runGitCommand, runGitCapture } from '../../git.js';
import { getRepoSourceConfig, getSourceDir } from '../../project-config.js';
import { forceInstallCompletion } from '../../completion.js';
import { getCompletionScript, resolveCompletionAdapter } from '../../completion/scripts.js';
import { adapterRegistry } from '../../adapters/index.js';
import { getTargetRepo } from '../../commands/helpers.js';
import { CliError, ExitCode } from '../../errors.js';
import { isJsonMode } from '../../runtime.js';
import { emitCommandError, emitJson, runWithStderrLogs } from '../output.js';
import { exitWithCode } from '../runner.js';

export function registerUtilityCommands(program: Command): void {
program
  .command('git')
  .description('Run git commands in the rules repository')
  .passThroughOptions()
  .allowUnknownOption(true)
  .allowExcessArguments(true)
  .argument('<args...>', 'Git command arguments')
  .action(async (args: string[]) => {
    const useJson = Boolean(program.opts().json || isJsonMode());
    try {
      const opts = program.opts();
      const currentRepo = await getTargetRepo(opts);
      if (useJson) {
        const gitArgs = args.filter(a => a !== '--json');
        const res = await runGitCapture(gitArgs, currentRepo.path);
        const ok = res.exitCode === 0;
        emitJson({
          ok,
          command: 'git',
          exitCode: ok ? ExitCode.SUCCESS : res.exitCode,
          stdout: res.stdout,
          stderr: res.stderr,
          errors: ok ? [] : [{
            code: /auth|username|terminal prompts|publickey/i.test(res.stderr) ? 'GIT_AUTH_ERROR' : 'GIT_ERROR',
            message: res.stderr.trim() || `git ${gitArgs.join(' ')} exited with code ${res.exitCode}`,
          }],
        });
        if (!ok) exitWithCode(ExitCode.GIT_ERROR);
        return;
      }
      await runGitCommand(args, currentRepo.path);
    } catch (error: any) {
      const code = emitCommandError('git', error, { json: useJson });
      exitWithCode(code);
    }
  });

// ============ Internal _complete command ============
program
  .command('_complete', { hidden: true })
  .argument('<type>', `Type of completion: ${adapterRegistry.all().map(adapter => adapter.name).join(', ')}`)
  .description('Internal command for shell completion')
  .action(async (type: string) => {
    try {
      const config = await getConfig();
      const currentRepo = config.currentRepo ? config.repos?.[config.currentRepo] : undefined;

      if (!currentRepo) {
        exitWithCode(0);
      }

      const repoDir = currentRepo.path;
      if (!await fs.pathExists(repoDir)) {
        exitWithCode(0);
      }

      const repoConfig = await getRepoSourceConfig(repoDir);
      const adapter = resolveCompletionAdapter(type);
      if (!adapter) {
        exitWithCode(0);
      }

      const sourceDir = getSourceDir(repoConfig, adapter.tool, adapter.subtype, adapter.defaultSourceDir);
      const fullPath = path.join(repoDir, sourceDir);
      if (!await fs.pathExists(fullPath)) {
        exitWithCode(0);
      }

      const items = await fs.readdir(fullPath);
      for (const item of items.sort((a, b) => a.localeCompare(b))) {
        if (!item.startsWith('.')) {
          console.log(item);
        }
      }
    } catch {
      exitWithCode(0);
    }
  });

// ============ Completion command group ============
const completionCmd = program
  .command('completion')
  .argument('[shell]', 'Shell type: bash, zsh, fish')
  .description('Output shell completion script')
  .action(async (shell?: string) => {
    const useJson = Boolean(program.opts().json || isJsonMode());
    try {
      if (!shell) {
        throw new CliError('Please specify a shell type: bash, zsh, or fish', {
          code: 'INVALID_USAGE',
          exitCode: ExitCode.INVALID_USAGE,
          next: ['ais completion bash', 'ais completion zsh', 'ais completion fish'],
        });
      }

      if (shell !== 'bash' && shell !== 'zsh' && shell !== 'fish') {
        throw new CliError(`Unknown shell: ${shell}. Supported: bash, zsh, fish`, {
          code: 'INVALID_USAGE',
          exitCode: ExitCode.INVALID_USAGE,
        });
      }

      const script = getCompletionScript(shell);
      if (useJson) {
        emitJson({ ok: true, command: 'completion', exitCode: ExitCode.SUCCESS, shell, script, errors: [] });
      } else {
        console.log(script);
      }
    } catch (error: any) {
      const code = emitCommandError('completion', error, { json: useJson });
      exitWithCode(code);
    }
  });

completionCmd
  .command('install')
  .description('Install shell completion to your shell config file')
  .option('-f, --force', 'Force reinstall even if already installed')
  .option('--json', 'Output result as JSON')
  .action(async (options: { force?: boolean; json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      if (useJson) {
        await runWithStderrLogs(() => forceInstallCompletion(options.force || false));
        emitJson({ ok: true, command: 'completion.install', exitCode: ExitCode.SUCCESS, errors: [] });
      } else {
        await forceInstallCompletion(options.force || false);
      }
    } catch (error: any) {
      const code = emitCommandError('completion.install', error, { json: useJson });
      exitWithCode(code);
    }
  });

}
