/**
 * Registry-driven `ais <tool>` command group.
 */

import path from 'path';
import { exitWithCode } from './runner.js';
import fs from 'fs-extra';
import chalk from 'chalk';
import { Command } from 'commander';
import { SyncAdapter } from '../adapters/types.js';
import { adapterRegistry } from '../adapters/index.js';
import { cliNameForTool, broadcastGroupForSubtype } from '../adapters/cli-groups.js';
import { registerAdapterCommands } from './register.js';
import { parseSourceDirParams } from './source-dir-parser.js';
import { handleImport, previewImport } from '../commands/handlers.js';
import { installEntriesForTool, installAllUserEntries } from '../commands/install.js';
import { handleAddAll } from '../commands/add-all.js';
import { getTargetRepo } from '../commands/helpers.js';
import { CliError, ExitCode, parseLinkModeOption } from './errors.js';
import { emitCommandError, emitJson, runWithStderrLogs } from './output.js';
import { isJsonMode } from './runtime.js';

/**
 * Collector for commander to accumulate multiple option values (e.g. repeated -s).
 */
function collect(value: string, previous: string[]): string[] {
  return previous ? previous.concat([value]) : [value];
}

function printAddAllSummary(
  result: { installed: number; skipped: number; conflicts: Array<{ entry: string; error: string }>; errors: Array<{ entry: string; error: string }> },
  quiet: boolean | undefined
): void {
  if (quiet) {
    return;
  }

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

function humanize(cliName: string): string {
  return cliName
    .split(/[-_]/)
    .map(part => (part.length > 0 ? part[0].toUpperCase() + part.slice(1) : part))
    .join(' ');
}

async function isDirectory(targetPath: string): Promise<boolean> {
  try {
    return (await fs.stat(targetPath)).isDirectory();
  } catch {
    return false;
  }
}

async function isFile(targetPath: string): Promise<boolean> {
  try {
    return (await fs.stat(targetPath)).isFile();
  } catch {
    return false;
  }
}

export interface ImportDetectionResult {
  adapter: SyncAdapter;
  resolvedName: string;
}

export async function detectImportAdapter(
  adapters: SyncAdapter[],
  projectPath: string,
  name: string
): Promise<ImportDetectionResult | null> {
  for (const adapter of adapters) {
    const targetPath = path.join(projectPath, adapter.targetDir, name);

    if (adapter.mode === 'directory') {
      if (await isDirectory(targetPath)) {
        return { adapter, resolvedName: name };
      }
    } else if (adapter.mode === 'file') {
      const suffixes = adapter.fileSuffixes && adapter.fileSuffixes.length > 0 ? adapter.fileSuffixes : [''];
      if (suffixes.some(suffix => suffix && name.endsWith(suffix)) && await isFile(targetPath)) {
        return { adapter, resolvedName: name };
      }
      for (const suffix of suffixes) {
        if (await isFile(`${targetPath}${suffix}`)) {
          return { adapter, resolvedName: `${name}${suffix}` };
        }
      }
    } else if (adapter.mode === 'hybrid') {
      if (await fs.pathExists(targetPath)) {
        return { adapter, resolvedName: name };
      }
      for (const suffix of adapter.hybridFileSuffixes ?? []) {
        if (await isFile(`${targetPath}${suffix}`)) {
          return { adapter, resolvedName: `${name}${suffix}` };
        }
      }
    }
  }
  return null;
}

function formatTargetDirList(dirs: string[]): string {
  if (dirs.length <= 1) return dirs[0] ?? '';
  if (dirs.length === 2) return `${dirs[0]} or ${dirs[1]}`;
  return `${dirs.slice(0, -1).join(', ')}, or ${dirs[dirs.length - 1]}`;
}

function printStubRedirect(options: {
  action: 'add' | 'remove';
  cliName: string;
  adapters: SyncAdapter[];
  primaryArg: string;
  secondaryArg?: string;
}): void {
  const { action, cliName, adapters, primaryArg, secondaryArg } = options;
  const defaultSubtype = adapters[0]?.subtype ?? '<subtype>';
  const subtypeList = adapters.map(a => a.subtype).join(', ');
  const localArgs = secondaryArg ? `${primaryArg} ${secondaryArg}` : primaryArg;
  const broadcastGroup = broadcastGroupForSubtype(defaultSubtype);

  const next: string[] = [`ais ${cliName} ${defaultSubtype} ${action} ${localArgs}`];
  if (broadcastGroup) {
    next.push(`ais ${broadcastGroup} ${action} ${primaryArg} --tools ${cliName}`);
  }

  if (isJsonMode()) {
    emitCommandError(`${cliName}.${action}`, new CliError(
      `\`ais ${cliName} ${action}\` no longer writes anything directly — pick a subtype (${subtypeList}).`,
      {
        code: 'INVALID_USAGE',
        exitCode: ExitCode.INVALID_USAGE,
        hint: `Specify one of ${cliName}'s subtypes: ${subtypeList}.`,
        next,
      }
    ), { json: true });
    return;
  }

  console.error(chalk.red(`\`ais ${cliName} ${action}\` no longer writes anything directly — pick a subtype.`));
  console.error(chalk.gray(`${cliName} subtypes: ${subtypeList}`));
  console.error(chalk.gray('Try one of:'));
  for (const cmd of next) {
    console.error(chalk.gray(`  ${cmd}`));
  }
}

export function registerToolGroup(program: Command, tool: string): void {
  const adapters = adapterRegistry.getForTool(tool);
  if (adapters.length === 0) {
    return;
  }

  const cliName = cliNameForTool(tool);
  const label = humanize(cliName);

  const group = program
    .command(cliName)
    .description(`Manage ${label} assets in a project`);

  // ---- subtype subgroups (already sorted A-Z by adapterRegistry.getForTool) ----
  for (const adapter of adapters) {
    const subgroup = group.command(adapter.subtype).description(`Manage ${label} ${adapter.subtype}`);
    registerAdapterCommands({ adapter, parentCommand: subgroup, programOpts: () => program.opts() });
  }

  // ---- ais <tool> install [-g|-u] [--dry-run] [--json] ----
  group
    .command('install')
    .description(`Install all ${label} entries from config`)
    .option('-g, --global', 'Install all user config entries (~/.config/ai-rules-sync/user.json)')
    .option('-u, --user', 'Alias for --global')
    .option('--dry-run', 'Preview changes without applying')
    .option('--json', 'Output result as JSON')
    .action(async (cmdOptions: { global?: boolean; user?: boolean; dryRun?: boolean; json?: boolean }) => {
      const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
      try {
        const isGlobal = Boolean(cmdOptions.global || cmdOptions.user);
        const report = isGlobal
          ? (useJson
              ? (await runWithStderrLogs(() => installAllUserEntries(adapters, { dryRun: cmdOptions.dryRun }))).report
              : (await installAllUserEntries(adapters, { dryRun: cmdOptions.dryRun })).report)
          : (useJson
              ? await runWithStderrLogs(() => installEntriesForTool(adapters, process.cwd(), { dryRun: cmdOptions.dryRun }))
              : await installEntriesForTool(adapters, process.cwd(), { dryRun: cmdOptions.dryRun }));

        const exitCode = report.conflicts.length > 0 ? ExitCode.CONFLICT : ExitCode.SUCCESS;
        if (useJson) {
          emitJson({
            ok: exitCode === ExitCode.SUCCESS,
            command: `${cliName}.install`,
            dryRun: Boolean(cmdOptions.dryRun),
            changed: report.linked > 0,
            exitCode,
            tool: cliName,
            scope: isGlobal ? 'user' : 'project',
            linked: report.linked,
            noop: report.noop,
            conflicts: report.conflicts,
            skipped: report.skipped,
            actions: report.actions,
            errors: report.conflicts.map(c => ({
              code: 'TARGET_CONFLICT',
              message: c.error,
              path: c.targetPath,
              entry: c.alias,
            })),
          });
        }

        if (exitCode !== ExitCode.SUCCESS) {
          exitWithCode(exitCode);
        }
      } catch (error: any) {
        const code = emitCommandError(`${cliName}.install`, error, { json: useJson });
        exitWithCode(code);
      }
    });

  // ---- ais <tool> add-all [...] ----
  group
    .command('add-all')
    .description(`Add all ${label} entries from repository`)
    .option('--dry-run', 'Preview without making changes')
    .option('-f, --force', 'Overwrite existing entries')
    .option('-i, --interactive', 'Prompt for each entry (requires TTY)')
    .option('-l, --local', 'Add to ai-rules-sync.local.json')
    .option('--skip-existing', 'Skip entries already in config')
    .option('--quiet', 'Minimal output')
    .option('--json', 'Output result as JSON')
    .option('-s, --source-dir <path>', 'Custom source directory (can be repeated)', collect)
    .action(async (options: {
      dryRun?: boolean;
      force?: boolean;
      interactive?: boolean;
      local?: boolean;
      skipExisting?: boolean;
      quiet?: boolean;
      json?: boolean;
      sourceDir?: string[];
    }) => {
      const useJson = Boolean(options.json || program.opts().json || isJsonMode());
      try {
        const projectPath = process.cwd();
        const opts = program.opts();
        const currentRepo = await getTargetRepo(opts);

        let sourceDirOverrides: ReturnType<typeof parseSourceDirParams> | undefined;
        if (options.sourceDir && options.sourceDir.length > 0) {
          try {
            sourceDirOverrides = parseSourceDirParams(options.sourceDir, tool);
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
            tools: [tool],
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
            command: `${cliName}.add-all`,
            dryRun: Boolean(options.dryRun),
            changed: result.installed > 0,
            exitCode,
            tool: cliName,
            installed: result.installed,
            skipped: result.skipped,
            conflicts: result.conflicts,
            actions: result.actions,
            errors: [
              ...result.conflicts.map(c => ({ code: 'TARGET_CONFLICT', message: c.error, path: c.targetPath, entry: c.entry })),
              ...result.errors.map(e => ({ code: 'RUNTIME_ERROR', message: e.error, entry: e.entry })),
            ],
          });
        } else {
          printAddAllSummary(result, options.quiet);
        }

        if (exitCode !== ExitCode.SUCCESS) {
          exitWithCode(exitCode);
        }
      } catch (error: any) {
        const code = emitCommandError(`${cliName}.add-all`, error, { json: useJson });
        exitWithCode(code);
      }
    });

  // ---- ais <tool> import <name> ----
  group
    .command('import <name>')
    .description(`Import ${label} entry from project to repository (auto-detects subtype)`)
    .option('-l, --local', 'Add to ai-rules-sync.local.json (private)')
    .option('-m, --message <message>', 'Custom git commit message')
    .option('-f, --force', 'Overwrite if entry already exists in repository')
    .option('-p, --push', 'Push to remote repository after commit')
    .option('--link-mode <mode>', 'Link strategy: auto, symlink, junction, hardlink, or copy')
    .option('--dry-run', 'Preview changes without applying')
    .option('--json', 'Output result as JSON')
    .action(async (name: string, options) => {
      const useJson = Boolean(options.json || program.opts().json || isJsonMode());
      try {
        const linkMode = parseLinkModeOption(options.linkMode);
        const projectPath = process.cwd();
        const repo = await getTargetRepo(program.opts());
        const detected = await detectImportAdapter(adapters, projectPath, name);

        if (!detected) {
          const dirs = formatTargetDirList(adapters.map(a => a.targetDir));
          throw new CliError(`Entry "${name}" not found in ${dirs}.`, {
            code: 'ENTRY_NOT_FOUND',
            exitCode: ExitCode.GENERAL_ERROR,
          });
        }

        const { adapter: foundAdapter, resolvedName } = detected;
        const ctx = { projectPath, repo, isLocal: options.local || false };

        if (useJson && options.dryRun) {
          const preview = await previewImport(foundAdapter, ctx, resolvedName, options);
          if (preview.sourceIsSymlink) {
            throw new CliError(`Entry "${resolvedName}" is already a symlink (already managed by ai-rules-sync)`, {
              code: 'TARGET_CONFLICT',
              exitCode: ExitCode.CONFLICT,
              path: preview.sourcePath,
            });
          }
          if (preview.destinationExists && !options.force) {
            throw new CliError(`Entry "${resolvedName}" already exists in rules repository at ${preview.destinationPath}. Use --force to overwrite.`, {
              code: 'IMPORT_CONFLICT',
              exitCode: ExitCode.CONFLICT,
              path: preview.destinationPath,
            });
          }
          emitJson({
            ok: true,
            command: `${cliName}.import`,
            dryRun: true,
            changed: true,
            exitCode: ExitCode.SUCCESS,
            tool: cliName,
            subtype: foundAdapter.subtype,
            name: resolvedName,
            preview,
            actions: [
              { op: 'commit', tool: foundAdapter.tool, subtype: foundAdapter.subtype, entry: resolvedName, sourcePath: preview.sourcePath, targetPath: preview.destinationPath, status: 'will-do' },
            ],
            errors: [],
          });
          return;
        }

        if (!useJson) {
          console.log(chalk.gray(`Detected ${foundAdapter.subtype}: ${resolvedName}`));
        }
        const run = () => handleImport(foundAdapter, ctx, resolvedName, { ...options, linkMode });
        if (useJson) await runWithStderrLogs(run);
        else await run();

        if (useJson) {
          emitJson({
            ok: true,
            command: `${cliName}.import`,
            dryRun: Boolean(options.dryRun),
            changed: !options.dryRun,
            exitCode: ExitCode.SUCCESS,
            tool: cliName,
            subtype: foundAdapter.subtype,
            name: resolvedName,
            errors: [],
          });
        }
      } catch (error: any) {
        const code = emitCommandError(`${cliName}.import`, error, { json: useJson });
        exitWithCode(code);
      }
    });

  // ---- hidden ais <tool> add/remove stubs ----
  group
    .command('add <name> [alias]', { hidden: true })
    .action((name: string, alias: string | undefined) => {
      printStubRedirect({ action: 'add', cliName, adapters, primaryArg: name, secondaryArg: alias });
      exitWithCode(ExitCode.INVALID_USAGE);
    });

  group
    .command('remove <alias>', { hidden: true })
    .action((alias: string) => {
      printStubRedirect({ action: 'remove', cliName, adapters, primaryArg: alias });
      exitWithCode(ExitCode.INVALID_USAGE);
    });
}
