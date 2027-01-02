import type { Command } from 'commander';
import chalk from 'chalk';
import { getUserProjectConfig } from '../../config.js';
import { getCombinedProjectConfig } from '../../project-config.js';
import { adapterRegistry } from '../../adapters/index.js';
import { handleImport, previewImport } from '../../commands/handlers.js';
import { installEntriesForTool, installAllUserEntries } from '../../commands/install.js';
import { handleAddAll } from '../../commands/add-all.js';
import { updateRepositories, initRulesRepository } from '../../commands/lifecycle.js';
import { parseCsvOption } from '../csv-option.js';
import { CliError, ExitCode, parseLinkModeOption } from '../../errors.js';
import { isJsonMode } from '../../runtime.js';
import { emitCommandError, emitJson, runWithStderrLogs } from '../output.js';
import { exitWithCode } from '../runner.js';
import path from 'path';
import fs from 'fs-extra';
import { getTargetRepo } from '../../commands/helpers.js';
import { parseSourceDirParams } from '../source-dir-parser.js';
import { collect, collectToolCounts, sortedToolCliNames } from './helpers.js';

export function registerLifecycleCommands(program: Command): void {
  program
  .command('update')
  .description('Update repositories used by current config and reinstall entries')
  .option('-g, --global', 'Update repositories from user config')
  .option('-u, --user', 'Alias for --global')
  .option('--dry-run', 'Preview updates without pulling repositories')
  .option('--json', 'Output results as JSON')
  .action(async (cmdOptions: { global?: boolean; user?: boolean; dryRun?: boolean; json?: boolean }) => {
    const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
    try {
      const opts = program.opts();
      const run = () => updateRepositories({
        projectPath: process.cwd(),
        user: Boolean(cmdOptions.global || cmdOptions.user),
        dryRun: cmdOptions.dryRun,
        target: opts.target
      });
      const result = useJson ? await runWithStderrLogs(run) : await run();
      const exitCode = result.failed > 0 ? ExitCode.GIT_ERROR : ExitCode.SUCCESS;

      if (useJson) {
        emitJson({
          ok: exitCode === ExitCode.SUCCESS,
          command: 'update',
          changed: result.updated > 0,
          exitCode,
          ...result,
          errors: result.entries
            .filter(e => e.action === 'error')
            .map(e => ({ code: 'GIT_ERROR', entry: e.repoName || e.repoUrl, message: e.message || 'Update failed' })),
        });
        if (exitCode !== ExitCode.SUCCESS) exitWithCode(exitCode);
        return;
      }

      if (result.total === 0) {
        console.log(chalk.yellow('No repository references found in the selected config.'));
        return;
      }

      console.log(chalk.bold(`${result.dryRun ? '[DRY RUN] ' : ''}Repository update (${result.scope} scope):`));
      for (const entry of result.entries) {
        const name = entry.repoName || entry.repoUrl;
        const detail = entry.message ? chalk.gray(` - ${entry.message}`) : '';
        const commitChange = entry.beforeCommit || entry.afterCommit
          ? chalk.gray(` (${entry.beforeCommit || '-'} -> ${entry.afterCommit || '-'})`)
          : '';
        const actionColor =
          entry.action === 'updated'
            ? chalk.green(entry.action)
            : entry.action === 'error'
              ? chalk.red(entry.action)
              : entry.action === 'would-update' || entry.action === 'would-clone'
                ? chalk.yellow(entry.action)
                : chalk.gray(entry.action);
        console.log(`  - ${chalk.cyan(name)}: ${actionColor}${commitChange}${detail}`);
      }

      console.log(chalk.bold('\nSummary:'));
      console.log(`  Updated: ${chalk.green(String(result.updated))}`);
      console.log(`  Unchanged: ${chalk.gray(String(result.unchanged))}`);
      console.log(`  Failed: ${result.failed > 0 ? chalk.red(String(result.failed)) : chalk.gray('0')}`);
      if (!result.dryRun) {
        console.log(`  Reinstalled entries: ${result.reinstalled ? chalk.green('yes') : chalk.yellow('no')}`);
      }

      if (exitCode !== ExitCode.SUCCESS) {
        exitWithCode(exitCode);
      }
    } catch (error: any) {
      const code = emitCommandError('update', error, { json: useJson });
      exitWithCode(code);
    }
  });

program
  .command('init [name]')
  .description('Initialize an ai-rules-sync repository template (idempotent)')
  .option('-f, --force', 'Overwrite existing ai-rules-sync.json')
  .option('--no-dirs', 'Do not create default source directories')
  .option('--only <tools...>', 'Only include specified tools (e.g. claude codex cursor)')
  .option('--exclude <tools...>', 'Exclude specified tools')
  .option('--dry-run', 'Preview changes without creating files or directories')
  .option('--json', 'Output results as JSON')
  .action(async (name: string | undefined, cmdOptions: { force?: boolean; dirs?: boolean; only?: string[]; exclude?: string[]; dryRun?: boolean; json?: boolean }) => {
    const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
    try {
      const result = await initRulesRepository({
        cwd: process.cwd(),
        name,
        force: cmdOptions.force,
        createDirs: cmdOptions.dirs,
        dryRun: cmdOptions.dryRun,
        only: cmdOptions.only,
        exclude: cmdOptions.exclude
      });

      if (useJson) {
        emitJson({
          ok: true,
          command: 'init',
          exitCode: ExitCode.SUCCESS,
          ...result,
          errors: [],
        });
        return;
      }

      const prefix = result.dryRun ? '[DRY RUN] ' : '';
      if (!result.changed) {
        console.log(chalk.gray(`${prefix}Repository template at ${result.projectPath} is already up-to-date.`));
        return;
      }
      console.log(chalk.green(`${prefix}${result.dryRun ? 'Would initialize' : 'Initialized'} repository template at ${result.projectPath}`));
      console.log(chalk.gray(`Config: ${result.configPath}`));
      if (result.createdDirectories.length > 0) {
        console.log(chalk.gray(`${result.dryRun ? 'Would create' : 'Created'} ${result.createdDirectories.length} source directories.`));
      } else {
        console.log(chalk.gray('No source directories created.'));
      }
    } catch (error: any) {
      const code = emitCommandError('init', error, { json: useJson });
      exitWithCode(code);
    }
  });

// ============ Install command ============
program
  .command('install')
  .description('Install all entries from config (project scope by default)')
  .option('-g, --global', 'Install all user config entries (~/.config/ai-rules-sync/user.json)')
  .option('-u, --user', 'Alias for --global')
  .option('--link-mode <mode>', 'Link strategy: auto, symlink, junction, hardlink, or copy')
  .option('--dry-run', 'Preview changes without applying')
  .option('--json', 'Output results as JSON')
  .action(async (cmdOptions: { global?: boolean; user?: boolean; linkMode?: string; dryRun?: boolean; json?: boolean }) => {
    const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
    try {
      const linkMode = parseLinkModeOption(cmdOptions.linkMode);
      const isGlobal = Boolean(cmdOptions.global || cmdOptions.user);

      if (isGlobal) {
        const { report } = useJson
          ? await runWithStderrLogs(() => installAllUserEntries(adapterRegistry.all(), { dryRun: cmdOptions.dryRun, linkMode }))
          : await installAllUserEntries(adapterRegistry.all(), { dryRun: cmdOptions.dryRun, linkMode });
        const counts = collectToolCounts(await getUserProjectConfig());
        const exitCode = report.errors.length > 0
          ? ExitCode.GENERAL_ERROR
          : report.conflicts.length > 0
            ? ExitCode.CONFLICT
            : ExitCode.SUCCESS;

        if (useJson) {
          emitJson({
            ok: exitCode === ExitCode.SUCCESS,
            command: 'install',
            scope: 'user',
            dryRun: Boolean(cmdOptions.dryRun),
            changed: report.linked > 0,
            exitCode,
            totalEntries: counts.total,
            perTool: counts.perTool,
            linked: report.linked,
            noop: report.noop,
            conflicts: report.conflicts,
            skipped: report.skipped,
            actions: report.actions,
            errors: [
              ...report.conflicts.map(c => ({
                code: 'TARGET_CONFLICT',
                message: c.error,
                path: c.targetPath,
                entry: c.alias,
              })),
              ...report.errors.map(e => ({
                code: 'INSTALL_ERROR',
                message: e.error,
                entry: `${e.tool}/${e.subtype}/${e.alias}`,
              })),
            ],
          });
        }
        if (exitCode !== ExitCode.SUCCESS) exitWithCode(exitCode);
        return;
      }

      const projectPath = process.cwd();
      const report = useJson
        ? await runWithStderrLogs(() => installEntriesForTool(adapterRegistry.all(), projectPath, { dryRun: cmdOptions.dryRun, linkMode }))
        : await installEntriesForTool(adapterRegistry.all(), projectPath, { dryRun: cmdOptions.dryRun, linkMode });
      const counts = collectToolCounts(await getCombinedProjectConfig(projectPath));
      const exitCode = report.errors.length > 0
        ? ExitCode.GENERAL_ERROR
        : report.conflicts.length > 0
          ? ExitCode.CONFLICT
          : ExitCode.SUCCESS;

      if (useJson) {
        emitJson({
          ok: exitCode === ExitCode.SUCCESS,
          command: 'install',
          scope: 'project',
          dryRun: Boolean(cmdOptions.dryRun),
          changed: report.linked > 0,
          exitCode,
          totalEntries: counts.total,
          perTool: counts.perTool,
          linked: report.linked,
          noop: report.noop,
          conflicts: report.conflicts,
          skipped: report.skipped,
          actions: report.actions,
          errors: [
            ...report.conflicts.map(c => ({
              code: 'TARGET_CONFLICT',
              message: c.error,
              path: c.targetPath,
              entry: c.alias,
            })),
            ...report.errors.map(e => ({
              code: 'INSTALL_ERROR',
              message: e.error,
              entry: `${e.tool}/${e.subtype}/${e.alias}`,
            })),
          ],
        });
      }
      if (exitCode !== ExitCode.SUCCESS) exitWithCode(exitCode);
    } catch (error: any) {
      const code = emitCommandError('install', error, { json: useJson });
      exitWithCode(code);
    }
  });

// Top-level add-all command
program
  .command('add-all')
  .description('Discover and install all configurations from rules repository')
  .option('--tools <tools>', `Filter by tools (comma-separated): ${sortedToolCliNames.join(',')}`)
  .option('--adapters <adapters>', 'Filter by adapter names (comma-separated)')
  .option('--dry-run', 'Preview without making changes')
  .option('-f, --force', 'Overwrite existing entries')
  .option('-i, --interactive', 'Prompt for each entry (requires TTY)')
  .option('-l, --local', 'Add to ai-rules-sync.local.json')
  .option('--skip-existing', 'Skip entries already in config')
  .option('--quiet', 'Minimal output')
  .option('--json', 'Output results as JSON')
  .option('-s, --source-dir <path>', 'Custom source directory in format tool.subtype=path (can be repeated)', collect)
  .action(async (options) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      const projectPath = process.cwd();
      const opts = program.opts();
      const currentRepo = await getTargetRepo({ ...opts, readOnly: Boolean(options.dryRun) });

      let sourceDirOverrides: ReturnType<typeof parseSourceDirParams> | undefined;
      if (options.sourceDir && options.sourceDir.length > 0) {
        try {
          sourceDirOverrides = parseSourceDirParams(options.sourceDir);
        } catch (error: any) {
          throw new CliError(`Error parsing --source-dir: ${error.message}`, {
            code: 'INVALID_USAGE',
            exitCode: ExitCode.INVALID_USAGE,
          });
        }
      }

      const run = () => handleAddAll(
        projectPath,
        currentRepo,
        adapterRegistry,
        {
          target: opts.target,
          tools: parseCsvOption(options.tools),
          adapters: parseCsvOption(options.adapters),
          dryRun: options.dryRun,
          force: options.force,
          interactive: options.interactive,
          isLocal: options.local,
          skipExisting: options.skipExisting,
          quiet: useJson ? true : options.quiet,
          sourceDirOverrides
        }
      );

      const result = useJson ? await runWithStderrLogs(run) : await run();
      const exitCode = result.errors.length > 0
        ? ExitCode.GENERAL_ERROR
        : result.conflicts.length > 0
          ? ExitCode.CONFLICT
          : ExitCode.SUCCESS;

      if (useJson) {
        emitJson({
          ok: exitCode === ExitCode.SUCCESS,
          command: 'add-all',
          dryRun: Boolean(options.dryRun),
          changed: result.installed > 0,
          exitCode,
          installed: result.installed,
          skipped: result.skipped,
          conflicts: result.conflicts,
          actions: result.actions,
          errors: [
            ...result.conflicts.map(c => ({ code: 'TARGET_CONFLICT', message: c.error, path: c.targetPath, entry: c.entry })),
            ...result.errors.map(e => ({ code: 'RUNTIME_ERROR', message: e.error, entry: e.entry })),
          ],
        });
      } else if (!options.quiet) {
        console.log(chalk.bold('\nSummary:'));
        console.log(chalk.green(`  Installed: ${result.installed}`));
        if (result.skipped > 0) {
          console.log(chalk.yellow(`  Skipped: ${result.skipped}`));
        }
        if (result.conflicts.length > 0) {
          console.log(chalk.red(`  Conflicts: ${result.conflicts.length}`));
          result.conflicts.forEach(c => console.log(chalk.red(`    - ${c.entry}: ${c.error}`)));
        }
        if (result.errors.length > 0) {
          console.log(chalk.red(`  Errors: ${result.errors.length}`));
          result.errors.forEach(e => {
            console.log(chalk.red(`    - ${e.entry}: ${e.error}`));
          });
        }
      }

      if (exitCode !== ExitCode.SUCCESS) {
        exitWithCode(exitCode);
      }
    } catch (error: any) {
      const code = emitCommandError('add-all', error, { json: useJson });
      exitWithCode(code);
    }
  });

// Top-level import command (auto-detect)
program
  .command('import <name>')
  .description('Import an existing file/directory to rules repository (auto-detects tool)')
  .option('-l, --local', 'Add to ai-rules-sync.local.json (private)')
  .option('-m, --message <message>', 'Custom git commit message')
  .option('-f, --force', 'Overwrite if entry already exists in repository')
  .option('-p, --push', 'Push to remote repository after commit')
  .option('--link-mode <mode>', 'Link strategy: auto, symlink, junction, hardlink, or copy')
  .option('--dry-run', 'Preview changes without applying')
  .option('--json', 'Output result as JSON')
  .action(async (name, options) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      const linkMode = parseLinkModeOption(options.linkMode);
      const projectPath = process.cwd();
      const opts = program.opts();
      const currentRepo = await getTargetRepo({ ...opts, readOnly: Boolean(options.dryRun) });

      const allAdapters = adapterRegistry.all();
      let foundAdapter = null;

      for (const adapter of allAdapters) {
        const targetPath = path.join(projectPath, adapter.targetDir, name);
        if (await fs.pathExists(targetPath)) {
          foundAdapter = adapter;
          break;
        }
      }

      if (!foundAdapter) {
        throw new CliError(`Entry "${name}" not found in any known location. Try: ais <tool> <subtype> import ${name}`, {
          code: 'ENTRY_NOT_FOUND',
          exitCode: ExitCode.GENERAL_ERROR,
          next: [`ais cursor rules import ${name}`],
        });
      }

      const ctx = { projectPath, repo: currentRepo, isLocal: options.local || false };

      if (useJson && options.dryRun) {
        const preview = await previewImport(foundAdapter, ctx, name, options);
        if (preview.sourceIsSymlink) {
          throw new CliError(`Entry "${name}" is already a symlink (already managed by ai-rules-sync)`, {
            code: 'TARGET_CONFLICT',
            exitCode: ExitCode.CONFLICT,
            path: preview.sourcePath,
          });
        }
        if (preview.destinationExists && !options.force) {
          throw new CliError(`Entry "${name}" already exists in rules repository at ${preview.destinationPath}. Use --force to overwrite.`, {
            code: 'IMPORT_CONFLICT',
            exitCode: ExitCode.CONFLICT,
            path: preview.destinationPath,
          });
        }
        emitJson({
          ok: true,
          command: 'import',
          dryRun: true,
          changed: true,
          exitCode: ExitCode.SUCCESS,
          tool: foundAdapter.tool,
          subtype: foundAdapter.subtype,
          name,
          preview,
          actions: [
            { op: 'commit', tool: foundAdapter.tool, subtype: foundAdapter.subtype, entry: name, sourcePath: preview.sourcePath, targetPath: preview.destinationPath, status: 'will-do' },
          ],
          errors: [],
        });
        return;
      }

      if (!useJson) {
        console.log(chalk.gray(`Detected ${foundAdapter.tool} ${foundAdapter.subtype}: ${name}`));
      }
      const run = () => handleImport(foundAdapter, ctx, name, { ...options, linkMode });
      if (useJson) await runWithStderrLogs(run);
      else await run();

      if (useJson) {
        emitJson({
          ok: true,
          command: 'import',
          dryRun: Boolean(options.dryRun),
          changed: !options.dryRun,
          exitCode: ExitCode.SUCCESS,
          tool: foundAdapter.tool,
          subtype: foundAdapter.subtype,
          name,
          errors: [],
        });
      }
    } catch (error: any) {
      const code = emitCommandError('import', error, { json: useJson });
      exitWithCode(code);
    }
  });

}
