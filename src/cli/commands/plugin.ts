import type { Command } from 'commander';
import chalk from 'chalk';
import { ExitCode } from '../../errors.js';
import { isJsonMode } from '../../runtime.js';
import { pluginRegistry, trustPlugin, untrustPlugin, listTrustedPlugins } from '../../plugins/index.js';
import { emitCommandError, emitJson } from '../output.js';
import { exitWithCode } from '../runner.js';

export function registerPluginCommands(program: Command): void {
  const pluginCmd = program
    .command('plugin')
    .description('Inspect and manage ESM plugins and trust permissions');

  pluginCmd
    .command('list')
    .description('List loaded, disabled, and skipped (untrusted) plugins')
    .option('--json', 'Output results as JSON')
    .action(async (cmdOptions: { json?: boolean }) => {
      const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
      try {
        const plugins = pluginRegistry.listStatuses();
        const trusted = await listTrustedPlugins();

        if (useJson) {
          emitJson({
            ok: true,
            command: 'plugin.list',
            exitCode: ExitCode.SUCCESS,
            count: plugins.length,
            plugins,
            trusted,
            errors: [],
          });
          return;
        }

        if (plugins.length === 0) {
          console.log(chalk.gray('No plugins configured.'));
          return;
        }

        console.log(chalk.bold(`Plugins (${plugins.length}):`));
        for (const p of plugins) {
          const label = p.name ? `${p.name}${p.version ? `@${p.version}` : ''}` : p.specifier;
          const statusColor =
            p.status === 'loaded'
              ? chalk.green(p.status)
              : p.status === 'skipped-untrusted'
                ? chalk.yellow(p.status)
                : p.status === 'disabled'
                  ? chalk.gray(p.status)
                  : chalk.red(p.status);
          console.log(`  - ${chalk.cyan(label)} [${statusColor}] (${p.source}: ${p.specifier})`);
          if (p.adapters.length > 0) {
            console.log(chalk.gray(`      adapters: ${p.adapters.join(', ')}`));
          }
          if (p.hooks.length > 0) {
            console.log(chalk.gray(`      hooks: ${p.hooks.join(', ')}`));
          }
          if (p.reason) {
            console.log(chalk.gray(`      reason: ${p.reason}`));
          }
        }
      } catch (error) {
        const code = emitCommandError('plugin.list', error, { json: useJson });
        exitWithCode(code);
      }
    });

  pluginCmd
    .command('trust <specifier>')
    .description('Trust a project plugin specifier in ~/.ais/trusted-plugins.json')
    .option('-g, --global', 'Trust this specifier across all projects instead of only the current project')
    .option('--json', 'Output results as JSON')
    .action(async (specifier: string, cmdOptions: { global?: boolean; json?: boolean }) => {
      const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
      try {
        const projectPath = cmdOptions.global ? undefined : process.cwd();
        const res = await trustPlugin(specifier, projectPath);
        if (useJson) {
          emitJson({
            ok: true,
            command: 'plugin.trust',
            changed: res.added,
            exitCode: ExitCode.SUCCESS,
            specifier,
            scope: cmdOptions.global ? 'global' : 'project',
            ...(projectPath ? { projectPath } : {}),
            storePath: res.storePath,
            entry: res.entry,
            errors: [],
          });
          return;
        }
        if (res.added) {
          console.log(chalk.green(`Trusted plugin "${specifier}" (${cmdOptions.global ? 'global' : projectPath}).`));
        } else {
          console.log(chalk.gray(`Plugin "${specifier}" is already trusted.`));
        }
      } catch (error) {
        const code = emitCommandError('plugin.trust', error, { json: useJson });
        exitWithCode(code);
      }
    });

  pluginCmd
    .command('untrust <specifier>')
    .description('Revoke trust for a plugin specifier in ~/.ais/trusted-plugins.json')
    .option('-g, --global', 'Remove matching trust entries across all projects')
    .option('--json', 'Output results as JSON')
    .action(async (specifier: string, cmdOptions: { global?: boolean; json?: boolean }) => {
      const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
      try {
        const projectPath = cmdOptions.global ? undefined : process.cwd();
        const res = await untrustPlugin(specifier, projectPath);
        if (useJson) {
          emitJson({
            ok: true,
            command: 'plugin.untrust',
            changed: res.removed > 0,
            exitCode: ExitCode.SUCCESS,
            specifier,
            scope: cmdOptions.global ? 'global' : 'project',
            removed: res.removed,
            storePath: res.storePath,
            errors: [],
          });
          return;
        }
        if (res.removed > 0) {
          console.log(chalk.green(`Removed ${res.removed} trust entry(ies) for "${specifier}".`));
        } else {
          console.log(chalk.gray(`No trust entry found for "${specifier}".`));
        }
      } catch (error) {
        const code = emitCommandError('plugin.untrust', error, { json: useJson });
        exitWithCode(code);
      }
    });
}
