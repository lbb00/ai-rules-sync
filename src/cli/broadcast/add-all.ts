import os from 'os';
import path from 'path';
import chalk from 'chalk';
import { Command } from 'commander';
import { exitWithCode } from '../runner.js';
import { SyncAdapter } from '../../adapters/types.js';
import { cliNameForTool } from '../../adapters/cli-groups.js';
import { getCombinedProjectConfig } from '../../project-config.js';
import { getUserProjectConfig } from '../../config.js';
import { handleAdd, CommandContext, AddOptions } from '../../commands/handlers.js';
import { getTargetRepo } from '../../commands/helpers.js';
import { discoverEntriesForAdapter } from '../../commands/add-all.js';
import { ExitCode, PluginError, parseLinkModeOption } from '../errors.js';
import { getLogger } from '../../logger.js';
import { pluginRegistry } from '../../plugins/index.js';
import { emitCommandError, emitJson } from '../output.js';
import { isJsonMode } from '../runtime.js';
import {
  isEntryConfigured,
  resolveConfiguredScopeAdapters,
  runQuietly,
} from './scope.js';
import { buildAddPreviewRow } from './preview.js';

export interface AddAllCmdOptions {
  tools?: string[];
  all?: boolean;
  profile?: string;
  global?: boolean;
  user?: boolean;
  local?: boolean;
  dryRun?: boolean;
  force?: boolean;
  json?: boolean;
}

/**
 * "ais <group> add-all --tools ..." — discover every entry the repo has for
 * this group's subtype and add each one to the target tools, instead of
 * naming them one by one. Reuses discoverEntriesForAdapter (the same
 * directory-listing logic behind the top-level `ais add-all`), but recomputes
 * "already configured" via isEntryConfigured with the correctly-scoped
 * config — discoverEntriesForAdapter's own alreadyInConfig always reads
 * project config, which would be wrong for --user (project config doesn't
 * exist at $HOME).
 */
export async function runAddAll(
  groupName: string,
  groupMembers: SyncAdapter[],
  program: Command,
  options: AddAllCmdOptions
): Promise<void> {
  try {
    const isGlobal = !!(options.global || options.user);
    const targets = await resolveConfiguredScopeAdapters(groupName, groupMembers, options);
    const repo = await getTargetRepo({ ...program.opts(), readOnly: Boolean(options.dryRun) });
    const projectPath = isGlobal ? os.homedir() : process.cwd();
    const projectConfig = isGlobal ? await getUserProjectConfig() : await getCombinedProjectConfig(process.cwd());

    const useJsonEarly = Boolean(options.json || program.opts().json || isJsonMode());
    const dryHookBase = options.dryRun
      ? {
          command: 'add' as const,
          cwd: projectPath,
          userMode: isGlobal,
          dryRun: true,
          jsonMode: useJsonEarly,
          subtype: groupName,
          args: { addAll: true, tools: targets.map(t => t.tool), local: Boolean(options.local) },
          logger: getLogger(),
        }
      : null;
    if (dryHookBase) {
      await pluginRegistry.runBeforeHook('beforeAdd', { ...dryHookBase, phase: 'before' });
    }

    if (!useJsonEarly) {
      console.log(chalk.gray(`Using repository: ${chalk.cyan(repo.name)} (${repo.url})`));
    }

    type Row = { tool: string; cliName: string; entry: string; action: string; error?: string };
    const rows: Row[] = [];
    const errors: Array<{ entry: string; error: string }> = [];
    let installed = 0;
    let skipped = 0;
    const linkMode = parseLinkModeOption((options as any).linkMode);

    for (const adapter of targets) {
      const cliName = cliNameForTool(adapter.tool);
      const discovered = await discoverEntriesForAdapter(adapter, repo, projectPath);

      if (discovered.length === 0) {
        rows.push({ tool: adapter.tool, cliName, entry: '(none)', action: 'skip: no entries in repo' });
        continue;
      }

      for (const entry of discovered) {
        const alreadyConfigured = isEntryConfigured(projectConfig, adapter, entry.entryName);
        if (alreadyConfigured && !options.force) {
          skipped++;
          rows.push({ tool: adapter.tool, cliName, entry: entry.entryName, action: 'skip: already-configured' });
          continue;
        }

        if (options.dryRun) {
          const preview = await buildAddPreviewRow(adapter, repo, entry.entryName, undefined, isGlobal, linkMode);
          if (preview.action === 'skip: conflict') {
            skipped++;
            rows.push({
              tool: adapter.tool,
              cliName,
              entry: entry.entryName,
              action: 'skip: conflict',
              error: preview.error,
            });
          } else {
            installed++;
            rows.push({ tool: adapter.tool, cliName, entry: entry.entryName, action: 'will-add' });
          }
          continue;
        }

        const ctx: CommandContext = {
          projectPath,
          repo,
          isLocal: options.local || false,
          ...(isGlobal ? { user: true, skipIgnore: true, suppressUserGuidance: true } : {})
        };
        const addOptions: AddOptions = { local: options.local, user: isGlobal, linkMode };

        try {
          const result = await runQuietly(() => handleAdd(adapter, ctx, entry.entryName, undefined, addOptions));
          if (result.linked) {
            installed++;
            rows.push({ tool: adapter.tool, cliName, entry: entry.entryName, action: 'linked' });
          } else {
            // adapter.link() found a real (non-symlink) file/directory already at the
            // target and refused to overwrite it — report that honestly instead of
            // claiming success (see DotfileManager.add() in dotany/manager.ts).
            skipped++;
            const targetPath = path.join(adapter.targetDir, result.targetName);
            rows.push({ tool: adapter.tool, cliName, entry: entry.entryName, action: 'skip: conflict', error: `real file/directory already exists at ${targetPath} — not overwritten` });
          }
        } catch (error: any) {
          if (error instanceof PluginError) throw error;
          errors.push({ entry: `${cliName}/${entry.entryName}`, error: error.message });
          rows.push({ tool: adapter.tool, cliName, entry: entry.entryName, action: 'error', error: error.message });
        }
      }
    }

    if (dryHookBase) {
      await pluginRegistry.runAfterHook('afterAdd', { ...dryHookBase, phase: 'after', results: { rows, installed, skipped } });
    }

    const useJson = useJsonEarly;
    const conflictRows = rows.filter(r => r.action === 'skip: conflict');
    const exitCode = errors.length > 0
      ? ExitCode.GENERAL_ERROR
      : conflictRows.length > 0
        ? ExitCode.CONFLICT
        : ExitCode.SUCCESS;
    const structuredErrors = [
      ...errors.map(e => ({ code: 'RUNTIME_ERROR', entry: e.entry, message: e.error, error: e.error })),
      ...conflictRows.map(r => ({ code: 'TARGET_CONFLICT', entry: `${r.cliName}/${r.entry}`, message: r.error ?? 'Target conflict', error: r.error ?? 'Target conflict' })),
    ];

    if (useJson) {
      emitJson({
        ok: exitCode === ExitCode.SUCCESS,
        command: `${groupName}.add-all`,
        group: groupName,
        dryRun: !!options.dryRun,
        changed: installed > 0,
        exitCode,
        rows,
        errors: structuredErrors,
        installed,
        skipped
      });
      if (exitCode !== ExitCode.SUCCESS) exitWithCode(exitCode);
      return;
    }

    if (options.dryRun) {
      console.log(chalk.bold(`\n[DRY RUN] ais ${groupName} add-all — preview:\n`));
    } else {
      console.log('');
    }
    for (const row of rows) {
      const color = row.action === 'will-add' || row.action === 'linked' ? chalk.green
        : row.action === 'error' ? chalk.red
        : chalk.yellow;
      const suffix = row.error ? ` -> ${row.error}` : '';
      console.log(`  ${row.cliName.padEnd(12)} ${row.entry.padEnd(20)} ${color(row.action.padEnd(24))}${suffix}`);
    }

    if (options.dryRun) {
      const alreadyConfiguredCount = skipped - conflictRows.length;
      const summary = conflictRows.length > 0
        ? `${installed} would be installed, ${alreadyConfiguredCount} already configured, ${conflictRows.length} conflict(s)`
        : `${installed} would be installed, ${skipped} already configured`;
      console.log(chalk.gray(`\nTotal: ${summary}`));
      if (exitCode !== ExitCode.SUCCESS) {
        exitWithCode(exitCode);
      }
      return;
    }

    console.log(chalk.bold('\nSummary:'));
    console.log(chalk.green(`  Installed: ${installed}`));
    if (skipped > 0) {
      console.log(chalk.yellow(`  Skipped: ${skipped}`));
    }
    if (errors.length > 0) {
      console.log(chalk.red(`  Errors: ${errors.length}`));
      errors.forEach(e => console.log(chalk.red(`    - ${e.entry}: ${e.error}`)));
    }

    if (exitCode !== ExitCode.SUCCESS) {
      exitWithCode(exitCode);
    }
  } catch (error: any) {
    const code = emitCommandError(`${groupName}.add-all`, error, { json: Boolean(options.json || program.opts().json || isJsonMode()) });
    exitWithCode(code);
  }
}

