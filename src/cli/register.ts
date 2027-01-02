/**
 * Declarative CLI registration module
 * Reduces command registration duplication by generating commands from adapter configuration
 */

import os from 'os';
import { exitWithCode } from './runner.js';
import { addAddAllOptions, finalizeAddAllResult, finalizeInstallReport, parseSourceDirOption, runRespectingJson } from './action-helpers.js';
import path from 'path';
import { computeContentHash, isEffectiveModeCompatible } from '../dotany/index.js';
import { Command } from 'commander';
import chalk from 'chalk';
import { SyncAdapter } from '../adapters/types.js';
import { handleAdd, handleRemove, handleImport, previewImport, ImportCommandOptions } from '../commands/handlers.js';
import { installEntriesForAdapter, installUserEntriesForAdapter, createEmptyInstallReport } from '../commands/install.js';
import { getTargetRepo } from '../commands/helpers.js';
import { handleAddAll } from '../commands/add-all.js';
import { adapterRegistry } from '../adapters/index.js';
import { buildAddPreviewRow } from './broadcast.js';
import { resolveAddPreviewSourcePath } from './broadcast/preview.js';
import { CliError, ExitCode, parseLinkModeOption } from './errors.js';
import { emitCommandError, emitJson, runWithStderrLogs, ActionPlanItem } from './output.js';
import { getLogger } from '../logger.js';
import { pluginRegistry } from '../plugins/index.js';
import { isJsonMode } from './runtime.js';

/**
 * Options for registering commands for an adapter
 */
interface RegisterCommandsOptions {
  adapter: SyncAdapter;
  parentCommand: Command;
  programOpts: () => { target?: string; json?: boolean };
}

/**
 * Collector function for commander to accumulate multiple option values
 */

/**
 * Register add/remove/install/import commands for an adapter
 */
export function registerAdapterCommands(options: RegisterCommandsOptions): void {
  const { adapter, parentCommand, programOpts } = options;
  const entityName = getSingularName(adapter.subtype);
  const cmdPrefix = `${adapter.tool}.${adapter.subtype}`;

  // Add command
  parentCommand
    .command('add <name> [alias]')
    .description(`Sync ${adapter.tool} ${entityName} to project`)
    .option('-l, --local', 'Add to ai-rules-sync.local.json (private)')
    .option('-g, --global', 'Add to user config (~/.config/ai-rules-sync/user.json)')
    .option('-u, --user', 'Alias for --global')
    .option('-d, --target-dir <dir>', 'Custom target directory for this entry')
    .option('--link-mode <mode>', 'Link strategy: auto, symlink, junction, hardlink, or copy')
    .option('--dry-run', 'Preview changes without applying')
    .option('--json', 'Output result as JSON')
    .action(async (
      name: string,
      alias: string | undefined,
      cmdOptions: { local?: boolean; global?: boolean; user?: boolean; targetDir?: string; linkMode?: string; dryRun?: boolean; json?: boolean }
    ) => {
      const useJson = Boolean(cmdOptions.json || programOpts().json || isJsonMode());
      try {
        const linkMode = parseLinkModeOption(cmdOptions.linkMode);
        const repo = await getTargetRepo({ ...programOpts(), readOnly: Boolean(cmdOptions.dryRun) });
        const isUser = Boolean(cmdOptions.global || cmdOptions.user);
        const projectPath = isUser ? os.homedir() : process.cwd();

        if (cmdOptions.dryRun) {
          const resolvedTargetDirPreview = cmdOptions.targetDir || (isUser ? (adapter.userTargetDir || adapter.targetDir) : adapter.targetDir);
          const dryRunHookBase = {
            command: 'add' as const,
            cwd: projectPath,
            userMode: isUser,
            dryRun: true,
            jsonMode: useJson,
            tool: adapter.tool,
            subtype: adapter.subtype,
            targetDir: resolvedTargetDirPreview,
            args: { name, alias, isLocal: Boolean(cmdOptions.local), linkMode },
            logger: getLogger(),
          };
          await pluginRegistry.runBeforeHook('beforeAdd', { ...dryRunHookBase, phase: 'before' });
          const preview = await buildAddPreviewRow(adapter, repo, name, alias, isUser);
          const resolvedTargetDir = cmdOptions.targetDir || (isUser ? (adapter.userTargetDir || adapter.targetDir) : adapter.targetDir);
          const targetRel = path.join(resolvedTargetDir, preview.targetName);
          const targetAbs = path.join(projectPath, targetRel);
          const previewManager = adapter.forProject(projectPath, null, false, isUser, linkMode, true);
          const classified = await previewManager.classifyTarget(targetAbs);
          const isConflict = classified.kind === 'unmanaged' || classified.kind === 'managed-modified';
          const requestedMode = linkMode ?? previewManager.linkMode;

          const requestedSourcePath = preview.hit
            ? await resolveAddPreviewSourcePath(adapter, repo, name)
            : null;
          let isAlreadyLinked = false;
          if (requestedSourcePath) {
            if (classified.kind === 'symlink') {
              isAlreadyLinked = isEffectiveModeCompatible(requestedMode, 'symlink')
                && path.resolve(classified.resolvedTarget) === requestedSourcePath;
            } else if (classified.kind === 'hardlink') {
              isAlreadyLinked = classified.inSync
                && isEffectiveModeCompatible(requestedMode, 'hardlink')
                && path.resolve(classified.sourcePath) === requestedSourcePath;
            } else if (classified.kind === 'managed-clean') {
              isAlreadyLinked = isEffectiveModeCompatible(requestedMode, classified.meta.effectiveMode)
                && path.resolve(classified.meta.sourcePath) === requestedSourcePath
                && (await computeContentHash(requestedSourcePath).catch(() => null)) === classified.currentHash;
            }
          }

          const action: ActionPlanItem = isConflict
            ? {
                op: 'conflict',
                tool: adapter.tool,
                subtype: adapter.subtype,
                entry: name,
                sourcePath: preview.sourceDir,
                targetPath: targetRel,
                status: 'conflict',
                reason: classified.kind === 'managed-modified'
                  ? `Managed ${classified.meta.effectiveMode} at ${targetRel} has local user modifications — will not overwrite`
                  : `Real file/directory already exists at ${targetRel} — will not overwrite`,
              }
            : !preview.hit
              ? {
                  op: 'error',
                  tool: adapter.tool,
                  subtype: adapter.subtype,
                  entry: name,
                  sourcePath: preview.sourceDir,
                  targetPath: targetRel,
                  status: 'error',
                  reason: preview.error || `Entry "${name}" not found in repository (${preview.sourceDir})`,
                }
              : preview.configured && isAlreadyLinked
                ? {
                    op: 'link',
                    tool: adapter.tool,
                    subtype: adapter.subtype,
                    entry: name,
                    sourcePath: preview.sourceDir,
                    targetPath: targetRel,
                    status: 'noop',
                    reason: 'already-configured-and-linked',
                  }
                : {
                    op: 'link',
                    tool: adapter.tool,
                    subtype: adapter.subtype,
                    entry: name,
                    sourcePath: preview.sourceDir,
                    targetPath: targetRel,
                    status: 'will-do',
                  };

          const exitCode = isConflict
            ? ExitCode.CONFLICT
            : !preview.hit
              ? ExitCode.GENERAL_ERROR
              : ExitCode.SUCCESS;

          await pluginRegistry.runAfterHook('afterAdd', {
            ...dryRunHookBase,
            phase: 'after',
            results: { preview, action, exitCode },
          });

          if (useJson) {
            emitJson({
              ok: exitCode === ExitCode.SUCCESS,
              command: `${cmdPrefix}.add`,
              dryRun: true,
              changed: action.status === 'will-do',
              exitCode,
              tool: adapter.tool,
              subtype: adapter.subtype,
              name,
              ...(alias ? { alias } : {}),
              scope: isUser ? 'user' : 'project',
              preview,
              actions: [action],
              errors: exitCode === ExitCode.SUCCESS
                ? []
                : [{
                    code: isConflict ? 'TARGET_CONFLICT' : 'ENTRY_NOT_FOUND',
                    message: action.reason || 'Preview failed',
                    path: targetRel,
                  }],
            });
          } else {
            console.log(chalk.bold(`[DRY RUN] Add ${adapter.tool} ${adapter.subtype} "${name}"`));
            console.log(chalk.gray(`  Source (${preview.origin}): ${preview.sourceDir}`));
            console.log(chalk.gray(`  Target: ${targetRel}`));
            console.log(chalk.gray(`  Status: ${action.status}${action.reason ? ' (' + action.reason + ')' : ''}`));
          }

          if (exitCode !== ExitCode.SUCCESS) {
            exitWithCode(exitCode);
          }
          return;
        }

        const run = () => handleAdd(adapter, {
          projectPath,
          repo,
          isLocal: cmdOptions.local || false,
          user: isUser,
          skipIgnore: isUser
        }, name, alias, {
          local: cmdOptions.local,
          user: isUser,
          targetDir: cmdOptions.targetDir,
          linkMode,
        });

        const result = useJson ? await runWithStderrLogs(run) : await run();
        const targetDir = cmdOptions.targetDir || (isUser ? (adapter.userTargetDir || adapter.targetDir) : adapter.targetDir);
        const targetPath = path.join(targetDir, result.targetName);

        if (!result.linked) {
          throw new CliError(`Real file/directory already exists at ${targetPath} — not overwritten.`, {
            code: 'TARGET_CONFLICT',
            exitCode: ExitCode.CONFLICT,
            path: targetPath,
            hint: 'Move or remove the existing file/directory manually, then re-run.',
            next: ['ais doctor --json'],
          });
        }

        if (useJson) {
          emitJson({
            ok: true,
            command: `${cmdPrefix}.add`,
            dryRun: false,
            changed: true,
            exitCode: ExitCode.SUCCESS,
            tool: adapter.tool,
            subtype: adapter.subtype,
            scope: isUser ? 'user' : 'project',
            sourceName: result.sourceName,
            targetName: result.targetName,
            targetPath,
            linked: true,
            actions: [{
              op: 'link',
              tool: adapter.tool,
              subtype: adapter.subtype,
              entry: result.sourceName,
              targetPath,
              status: 'done',
            }],
            errors: [],
          });
        }
      } catch (error: any) {
        const code = emitCommandError(`${cmdPrefix}.add`, error, { json: useJson });
        exitWithCode(code);
      }
    });

  // Remove command
  parentCommand
    .command('remove <alias>')
    .alias('rm')
    .description(`Remove a ${adapter.tool} ${entityName} from project`)
    .option('-g, --global', 'Remove from user config')
    .option('-u, --user', 'Alias for --global')
    .option('--dry-run', 'Preview changes without applying')
    .option('--json', 'Output result as JSON')
    .action(async (alias: string, cmdOptions: { global?: boolean; user?: boolean; dryRun?: boolean; json?: boolean }) => {
      const useJson = Boolean(cmdOptions.json || programOpts().json || isJsonMode());
      try {
        const isUser = Boolean(cmdOptions.global || cmdOptions.user);
        const projectPath = isUser ? os.homedir() : process.cwd();
        const run = () => handleRemove(adapter, projectPath, alias, isUser, { dryRun: cmdOptions.dryRun });
        const result = useJson ? await runWithStderrLogs(run) : await run();

        if (useJson) {
          const changed = result.removedFrom.length > 0;
          emitJson({
            ok: true,
            command: `${cmdPrefix}.remove`,
            dryRun: Boolean(cmdOptions.dryRun),
            changed,
            exitCode: ExitCode.SUCCESS,
            tool: adapter.tool,
            subtype: adapter.subtype,
            scope: isUser ? 'user' : 'project',
            alias,
            removed: changed,
            removedFrom: result.removedFrom,
            actions: [{
              op: 'unlink',
              tool: adapter.tool,
              subtype: adapter.subtype,
              entry: alias,
              status: changed ? (cmdOptions.dryRun ? 'will-do' : 'done') : 'noop',
              ...(changed ? {} : { reason: 'not-configured' }),
            }],
            errors: [],
          });
        }
      } catch (error: any) {
        const code = emitCommandError(`${cmdPrefix}.remove`, error, { json: useJson });
        exitWithCode(code);
      }
    });

  // Install command
  parentCommand
    .command('install')
    .description(`Install all ${adapter.tool} ${adapter.subtype} from config`)
    .option('-g, --global', 'Install from user config')
    .option('-u, --user', 'Alias for --global')
    .option('--dry-run', 'Preview changes without applying')
    .option('--json', 'Output result as JSON')
    .action(async (cmdOptions: { global?: boolean; user?: boolean; dryRun?: boolean; json?: boolean }) => {
      const useJson = Boolean(cmdOptions.json || programOpts().json || isJsonMode());
      try {
        const isUser = Boolean(cmdOptions.global || cmdOptions.user);
        const report = createEmptyInstallReport(Boolean(cmdOptions.dryRun));

        if (isUser) {
          const run = () => installUserEntriesForAdapter(adapter, { dryRun: cmdOptions.dryRun, report });
          if (useJson) await runWithStderrLogs(run);
          else await run();
        } else {
          const run = () => installEntriesForAdapter(adapter, process.cwd(), { dryRun: cmdOptions.dryRun, report });
          if (useJson) await runWithStderrLogs(run);
          else await run();
        }

        finalizeInstallReport({
          command: `${cmdPrefix}.install`,
          report,
          dryRun: cmdOptions.dryRun,
          scope: isUser ? 'user' : 'project',
          useJson,
          extra: { tool: adapter.tool, subtype: adapter.subtype },
        });
      } catch (error: any) {
        const code = emitCommandError(`${cmdPrefix}.install`, error, { json: useJson });
        exitWithCode(code);
      }
    });

  // Add-all command
  addAddAllOptions(
    parentCommand
      .command('add-all')
      .description(`Add all ${adapter.tool} ${adapter.subtype} from repository`)
  )
    .action(async (cmdOptions: { dryRun?: boolean; force?: boolean; interactive?: boolean; local?: boolean; skipExisting?: boolean; quiet?: boolean; json?: boolean; sourceDir?: string[] }) => {
      const useJson = Boolean(cmdOptions.json || programOpts().json || isJsonMode());
      try {
        const projectPath = process.cwd();
        const repo = await getTargetRepo(programOpts());

        const sourceDirOverrides = parseSourceDirOption(cmdOptions.sourceDir, adapter.tool, adapter.subtype);

        const run = () => handleAddAll(
          projectPath,
          repo,
          adapterRegistry,
          {
            adapters: [adapter.name],
            dryRun: cmdOptions.dryRun,
            force: cmdOptions.force,
            interactive: cmdOptions.interactive,
            isLocal: cmdOptions.local,
            skipExisting: cmdOptions.skipExisting,
            quiet: useJson ? true : cmdOptions.quiet,
            sourceDirOverrides
          }
        );

        const result = await runRespectingJson(useJson, run);
        finalizeAddAllResult({
          command: `${cmdPrefix}.add-all`,
          result,
          dryRun: cmdOptions.dryRun,
          quiet: cmdOptions.quiet,
          useJson,
          extra: { tool: adapter.tool, subtype: adapter.subtype },
        });
      } catch (error: any) {
        const code = emitCommandError(`${cmdPrefix}.add-all`, error, { json: useJson });
        exitWithCode(code);
      }
    });

  // Import command
  parentCommand
    .command('import <name>')
    .description(`Import ${adapter.tool} ${entityName} from project to repository`)
    .option('-l, --local', 'Add to ai-rules-sync.local.json (private)')
    .option('-m, --message <message>', 'Custom git commit message')
    .option('-f, --force', 'Overwrite if entry already exists in repository')
    .option('-p, --push', 'Push to remote repository after commit')
    .option('--link-mode <mode>', 'Link strategy: auto, symlink, junction, hardlink, or copy')
    .option('--dry-run', 'Preview changes without applying')
    .option('--json', 'Output result as JSON')
    .action(async (name: string, cmdOptions: Omit<ImportCommandOptions, 'linkMode'> & { local?: boolean; dryRun?: boolean; json?: boolean; linkMode?: string }) => {
      const useJson = Boolean(cmdOptions.json || programOpts().json || isJsonMode());
      try {
        const linkMode = parseLinkModeOption(cmdOptions.linkMode);
        const repo = await getTargetRepo({ ...programOpts(), readOnly: Boolean(cmdOptions.dryRun) });
        const ctx = {
          projectPath: process.cwd(),
          repo,
          isLocal: cmdOptions.local || false
        };

        if (useJson && cmdOptions.dryRun) {
          const preview = await previewImport(adapter, ctx, name, { ...cmdOptions, linkMode });
          if (!preview.sourceExists) {
            throw new CliError(`Entry "${name}" not found in project at ${preview.sourcePath}`, {
              code: 'ENTRY_NOT_FOUND',
              exitCode: ExitCode.GENERAL_ERROR,
              path: preview.sourcePath,
            });
          }
          if (preview.sourceIsSymlink) {
            throw new CliError(`Entry "${name}" is already a symlink (already managed by ai-rules-sync)`, {
              code: 'TARGET_CONFLICT',
              exitCode: ExitCode.CONFLICT,
              path: preview.sourcePath,
            });
          }
          if (preview.destinationExists && !cmdOptions.force) {
            throw new CliError(`Entry "${name}" already exists in rules repository at ${preview.destinationPath}. Use --force to overwrite.`, {
              code: 'IMPORT_CONFLICT',
              exitCode: ExitCode.CONFLICT,
              path: preview.destinationPath,
              hint: 'Pass --force to overwrite the existing entry in the repository.',
            });
          }
          emitJson({
            ok: true,
            command: `${cmdPrefix}.import`,
            dryRun: true,
            changed: true,
            exitCode: ExitCode.SUCCESS,
            tool: adapter.tool,
            subtype: adapter.subtype,
            name,
            preview,
            actions: [
              { op: 'commit', tool: adapter.tool, subtype: adapter.subtype, entry: name, sourcePath: preview.sourcePath, targetPath: preview.destinationPath, status: 'will-do' },
              { op: 'write-config', targetPath: preview.configFileName, status: 'will-do' },
            ],
            errors: [],
          });
          return;
        }

        const run = () => handleImport(adapter, ctx, name, { ...cmdOptions, linkMode });
        if (useJson) await runWithStderrLogs(run);
        else await run();

        if (useJson) {
          emitJson({
            ok: true,
            command: `${cmdPrefix}.import`,
            dryRun: Boolean(cmdOptions.dryRun),
            changed: !cmdOptions.dryRun,
            exitCode: ExitCode.SUCCESS,
            tool: adapter.tool,
            subtype: adapter.subtype,
            name,
            errors: [],
          });
        }
      } catch (error: any) {
        const code = emitCommandError(`${cmdPrefix}.import`, error, { json: useJson });
        exitWithCode(code);
      }
    });
}

/**
 * Get singular name from plural subtype
 * e.g., 'rules' -> 'rule', 'skills' -> 'skill'
 */
function getSingularName(subtype: string): string {
  if (subtype.endsWith('s')) {
    return subtype.slice(0, -1);
  }
  return subtype;
}
