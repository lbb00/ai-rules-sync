import type { Command } from 'commander';
import {
  setRepoSourceDir,
  clearRepoSourceDir,
  showRepoConfig,
  listRepos,
  removeRepoConfig,
  pruneRepoConfigs,
  setProfile,
  removeProfile,
  listProfiles,
  handleUserConfigShow,
  handleUserConfigSet,
  handleUserConfigReset,
} from '../../commands/config.js';
import { isJsonMode } from '../../runtime.js';
import { CliError, ExitCode } from '../../errors.js';
import { parseCsvOption } from '../csv-option.js';
import { resolveToolByCliName } from '../../adapters/cli-groups.js';
import { sortedToolCliNames } from './helpers.js';
import { emitCommandError } from '../output.js';
import { exitWithCode } from '../runner.js';

export function registerConfigCommands(program: Command): void {
const configCmd = program
  .command('config')
  .description('Manage repository, profile, and user configuration');

const configRepo = configCmd
  .command('repo')
  .description('Manage repository settings');

configRepo
  .command('set-source <repoName> <toolSubtype> <path>')
  .description('Set custom source directory for a repository (format: tool.subtype, e.g., cursor.rules)')
  .option('--json', 'Output result as JSON')
  .action(async (repoName: string, toolSubtype: string, sourcePath: string, options: { json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await setRepoSourceDir(repoName, toolSubtype, sourcePath, { json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.repo.set-source', error, { json: useJson });
      exitWithCode(code);
    }
  });

configRepo
  .command('clear-source <repoName> [toolSubtype]')
  .description('Clear source directory configuration (if toolSubtype omitted, clears all)')
  .option('--json', 'Output result as JSON')
  .action(async (repoName: string, toolSubtype: string | undefined, options: { json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await clearRepoSourceDir(repoName, toolSubtype, { json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.repo.clear-source', error, { json: useJson });
      exitWithCode(code);
    }
  });

configRepo
  .command('show <repoName>')
  .description('Show repository configuration')
  .option('--json', 'Output configuration as JSON')
  .action(async (repoName: string, options: { json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await showRepoConfig(repoName, { json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.repo.show', error, { json: useJson });
      exitWithCode(code);
    }
  });

configRepo
  .command('list')
  .alias('ls')
  .description('List all repositories')
  .option('--json', 'Output repositories as JSON')
  .action(async (options: { json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await listRepos({ json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.repo.list', error, { json: useJson });
      exitWithCode(code);
    }
  });

configRepo
  .command('remove <repoName>')
  .alias('rm')
  .description('Remove a repository from AIS config without deleting local files')
  .option('--dry-run', 'Preview without changing config')
  .option('--json', 'Output result as JSON')
  .action(async (repoName: string, options: { dryRun?: boolean; json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await removeRepoConfig(repoName, { dryRun: options.dryRun, json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.repo.remove', error, { json: useJson });
      exitWithCode(code);
    }
  });

configRepo
  .command('prune')
  .description('Remove missing, temporary, and duplicate repository entries from AIS config')
  .option('--dry-run', 'Preview without changing config')
  .option('--json', 'Output result as JSON')
  .action(async (options: { dryRun?: boolean; json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await pruneRepoConfigs({ dryRun: options.dryRun, json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.repo.prune', error, { json: useJson });
      exitWithCode(code);
    }
  });

const configProfile = configCmd
  .command('profile')
  .description('Manage named tool profiles for broadcast commands');

configProfile
  .command('set <name>')
  .description('Create or replace a tool profile')
  .requiredOption('--tools <tools>', 'Comma-separated tool names')
  .option('--json', 'Output result as JSON')
  .action(async (name: string, options: { tools: string; json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      const tools = parseCsvOption(options.tools) ?? [];
      const unknown = tools.filter(tool => !resolveToolByCliName(tool));
      if (unknown.length > 0) {
        throw new CliError(`Unknown tools: ${unknown.join(', ')}.`, {
          code: 'UNKNOWN_TOOL',
          exitCode: ExitCode.INVALID_USAGE,
          hint: `Supported tools: ${sortedToolCliNames.join(', ')}`,
        });
      }
      await setProfile(name, tools, { json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.profile.set', error, { json: useJson });
      exitWithCode(code);
    }
  });

configProfile
  .command('remove <name>')
  .alias('rm')
  .description('Remove a tool profile')
  .option('--json', 'Output result as JSON')
  .action(async (name: string, options: { json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await removeProfile(name, { json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.profile.remove', error, { json: useJson });
      exitWithCode(code);
    }
  });

configProfile
  .command('list')
  .alias('ls')
  .description('List tool profiles')
  .option('--json', 'Output profiles as JSON')
  .action(async (options: { json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await listProfiles({ json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.profile.list', error, { json: useJson });
      exitWithCode(code);
    }
  });

const configUser = configCmd
  .command('user')
  .description('Manage user config path (~/.config/ai-rules-sync/user.json)');

configUser
  .command('show')
  .description('Show current user config path')
  .option('--json', 'Output result as JSON')
  .action(async (options: { json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await handleUserConfigShow({ json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.user.show', error, { json: useJson });
      exitWithCode(code);
    }
  });

configUser
  .command('set <path>')
  .description('Set custom user config path (supports ~ for home dir)')
  .option('--json', 'Output result as JSON')
  .action(async (customPath: string, options: { json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await handleUserConfigSet(customPath, { json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.user.set', error, { json: useJson });
      exitWithCode(code);
    }
  });

configUser
  .command('reset')
  .description('Reset user config path to default')
  .option('--json', 'Output result as JSON')
  .action(async (options: { json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await handleUserConfigReset({ json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.user.reset', error, { json: useJson });
      exitWithCode(code);
    }
  });

}
