import os from 'os';
import path from 'path';
import chalk from 'chalk';
import { Command } from 'commander';
import { exitWithCode } from '../runner.js';
import { SyncAdapter } from '../../adapters/types.js';
import { cliNameForTool } from '../../adapters/cli-groups.js';
import {
  getRepoSourceConfig,
  getSourceDirOverride,
  getSourceFileOverride,
  resolveSourceDir,
} from '../../project-config.js';
import { RepoConfig } from '../../config.js';
import { handleAdd, CommandContext, AddOptions } from '../../commands/handlers.js';
import { getTargetRepo } from '../../commands/helpers.js';
import { formatGlobalInstallGuidance } from '../../commands/install-guidance.js';
import { inspectSourceRecoverability } from '../../commands/recoverability.js';
import { ExitCode, PluginError, parseLinkModeOption } from '../errors.js';
import { getLogger } from '../../logger.js';
import { pluginRegistry } from '../../plugins/index.js';
import { emitCommandError, emitJson } from '../output.js';
import { isJsonMode } from '../runtime.js';
import {
  adapterTargetDir,
  repoHasEntry,
  resolveConfiguredScopeAdapters,
  runQuietly,
} from './scope.js';
import {
  buildAddPreviewRow,
  printAddPreviewTable,
  selectStrictFailures,
} from './preview.js';

export interface AddCmdOptions {
  tools?: string[];
  all?: boolean;
  profile?: string;
  global?: boolean;
  user?: boolean;
  local?: boolean;
  dryRun?: boolean;
  strict?: boolean;
  json?: boolean;
}

interface AddOneNameResult {
  results: Array<{ tool: string; cliName: string; hit: boolean; action: string; targetPath?: string; error?: string }>;
  errors: Array<{ entry: string; error: string }>;
  installed: number;
  skipped: number;
}

/** Runs `add` for a single entry name against an already-resolved target list. Split out from runAdd so a comma-separated name list can call it once per name and combine the results. */
async function addOneName(
  targets: SyncAdapter[],
  repo: RepoConfig,
  name: string,
  alias: string | undefined,
  isGlobal: boolean,
  options: AddCmdOptions
): Promise<AddOneNameResult> {
  const results: AddOneNameResult['results'] = [];
  const errors: AddOneNameResult['errors'] = [];
  let installed = 0;
  let skipped = 0;

  for (const adapter of targets) {
    const cliName = cliNameForTool(adapter.tool);
    const repoConfig = await getRepoSourceConfig(repo.path);
    const { dir } = resolveSourceDir(repoConfig, adapter.tool, adapter.subtype, adapter.defaultSourceDir);
    const repoSourceDir = path.join(repo.path, dir);
    const overrides = {
      sourceFileOverride: getSourceFileOverride(repoConfig, adapter.tool, adapter.subtype),
      sourceDirOverride: getSourceDirOverride(repoConfig, adapter.tool, adapter.subtype)
    };
    const { hit, error: resolveError } = await repoHasEntry(adapter, repo.path, dir, name, overrides);

    if (!hit) {
      const message = resolveError ?? `entry "${name}" not found in repository (checked ${repoSourceDir})`;
      if (options.strict) {
        errors.push({ entry: `${cliName}/${name}`, error: message });
        results.push({ tool: adapter.tool, cliName, hit: false, action: 'error', error: message });
        if (!options.json) {
          console.error(`  ${cliName.padEnd(12)} ${chalk.red('error'.padEnd(24))} -> ${message}`);
        }
      } else {
        skipped++;
        results.push({ tool: adapter.tool, cliName, hit: false, action: 'skipped: not-in-repo', ...(resolveError ? { error: resolveError } : {}) });
        if (!options.json) {
          console.log(`  ${cliName.padEnd(12)} ${chalk.yellow('skip: not-in-repo'.padEnd(24))} -> ${message}`);
        }
      }
      continue;
    }

    const ctx: CommandContext = {
      projectPath: isGlobal ? os.homedir() : process.cwd(),
      repo,
      isLocal: options.local || false,
      ...(isGlobal ? { user: true, skipIgnore: true, suppressUserGuidance: true } : {})
    };
    const linkMode = parseLinkModeOption((options as any).linkMode);
    const addOptions: AddOptions = { local: options.local, user: isGlobal, linkMode };

    try {
      // handleAdd is written for a single direct `ais <tool> <subtype> add`
      // invocation and prints its own "Using repository"/"Linked"/"Updated
      // config" lines unconditionally. Broadcasting to N tools would repeat
      // that whole block N times, so silence it here too (not just --json)
      // and print one aligned summary line per tool instead.
      const result = await runQuietly(() => handleAdd(adapter, ctx, name, alias, addOptions));
      const targetPath = path.join(isGlobal ? os.homedir() : process.cwd(), adapterTargetDir(adapter, isGlobal), result.targetName);
      if (result.linked) {
        installed++;
        results.push({ tool: adapter.tool, cliName, hit: true, action: 'added', targetPath });
        if (!options.json) {
          console.log(`  ${cliName.padEnd(12)} ${chalk.green('linked'.padEnd(24))} -> ${targetPath}`);
        }
      } else {
        // adapter.link() found a real (non-symlink) file/directory already at the
        // target and refused to overwrite it — report that honestly instead of
        // claiming success (see DotfileManager.add() in dotany/manager.ts).
        skipped++;
        const message = `real file/directory already exists at ${targetPath} — not overwritten`;
        results.push({ tool: adapter.tool, cliName, hit: true, action: 'skip: conflict', targetPath, error: message });
        if (!options.json) {
          console.log(`  ${cliName.padEnd(12)} ${chalk.yellow('skip: conflict'.padEnd(24))} -> ${message}`);
        }
      }
    } catch (error: any) {
      if (error instanceof PluginError) throw error;
      errors.push({ entry: `${cliName}/${name}`, error: error.message });
      results.push({ tool: adapter.tool, cliName, hit: true, action: 'error', error: error.message });
      if (!options.json) {
        console.error(`  ${cliName.padEnd(12)} ${chalk.red('error'.padEnd(24))} -> ${error.message}`);
      }
    }
  }

  return { results, errors, installed, skipped };
}

export async function runAdd(
  groupName: string,
  groupMembers: SyncAdapter[],
  program: Command,
  nameArg: string,
  alias: string | undefined,
  options: AddCmdOptions
): Promise<void> {
  try {
    // "ais skills add code-discovery,fix,review --tools ..." — comma list,
    // same convention as --tools. Alias only makes sense for a single name
    // (it renames the one entry being added), so multiple names + alias is
    // rejected rather than guessing which name it applies to.
    const names = nameArg.split(',').map(n => n.trim()).filter(Boolean);
    if (names.length === 0) {
      throw new Error(`"ais ${groupName} add" needs at least one entry name.`);
    }
    if (names.length > 1 && alias) {
      throw new Error(`"ais ${groupName} add": alias is only supported with a single entry name (got ${names.length} comma-separated names).`);
    }

    const isGlobal = !!(options.global || options.user);
    const targets = await resolveConfiguredScopeAdapters(groupName, groupMembers, options, {
      verb: 'add',
      args: [names[0], alias]
    });
    const repo = await getTargetRepo({ ...program.opts(), readOnly: Boolean(options.dryRun) });

    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    const effectiveOptions = { ...options, json: useJson };

    if (effectiveOptions.dryRun) {
      const dryHookBase = {
        command: 'add' as const,
        cwd: isGlobal ? os.homedir() : process.cwd(),
        userMode: isGlobal,
        dryRun: true,
        jsonMode: useJson,
        subtype: groupName,
        args: { names, alias, tools: targets.map(t => t.tool), local: Boolean(options.local) },
        logger: getLogger(),
      };
      await pluginRegistry.runBeforeHook('beforeAdd', { ...dryHookBase, phase: 'before' });
      const dryLinkMode = parseLinkModeOption((options as any).linkMode);
      const rowsByName = await Promise.all(names.map(n =>
        Promise.all(targets.map(adapter => buildAddPreviewRow(adapter, repo, n, alias, isGlobal, dryLinkMode)))
      ));
      const rows = rowsByName.flat();
      await pluginRegistry.runAfterHook('afterAdd', { ...dryHookBase, phase: 'after', results: rows });
      const strictFailures = selectStrictFailures(rows, effectiveOptions.strict);
      const conflictRows = rows.filter(r => r.action === 'skip: conflict');
      const dryExitCode = strictFailures.length > 0
        ? ExitCode.GENERAL_ERROR
        : conflictRows.length > 0
          ? ExitCode.CONFLICT
          : ExitCode.SUCCESS;

      if (useJson) {
        emitJson({
          ok: dryExitCode === ExitCode.SUCCESS,
          command: `${groupName}.add`,
          group: groupName,
          dryRun: true,
          changed: rows.some(r => r.action === 'will-add'),
          exitCode: dryExitCode,
          results: rows,
          errors: [
            ...strictFailures.map(r => ({
              code: 'ENTRY_NOT_FOUND',
              tool: r.tool,
              message: r.error ?? 'not found in repository',
              error: r.error ?? 'not found in repository',
            })),
            ...conflictRows.map(r => ({
              code: 'TARGET_CONFLICT',
              tool: r.tool,
              path: r.targetPath,
              message: r.error ?? `Real file/directory already exists at ${r.targetPath} — will not overwrite`,
              error: r.error ?? `Real file/directory already exists at ${r.targetPath} — will not overwrite`,
            })),
          ],
          installed: rows.filter(r => r.action === 'will-add').length,
          skipped: rows.filter(r => r.action !== 'will-add').length
        });
      } else {
        if (names.length === 1) {
          printAddPreviewTable(groupName, rows);
        } else {
          names.forEach((n, i) => {
            console.log(chalk.bold(`\n[DRY RUN] ais ${groupName} add ${n} — preview:\n`));
            for (const row of rowsByName[i]) {
              const color = row.action === 'will-add' ? chalk.green : chalk.yellow;
              const suffix = row.error ? chalk.red(` (${row.error})`) : '';
              console.log(`  ${row.cliName.padEnd(12)} (${row.origin.padEnd(8)}) ${color(row.action.padEnd(24))} -> ${row.targetPath}${suffix}`);
            }
          });
        }
        if (strictFailures.length > 0) {
          console.error(chalk.red(`\n--strict: ${strictFailures.length} tool(s) have no matching entry in the repository.`));
        }
      }

      if (dryExitCode !== ExitCode.SUCCESS) {
        exitWithCode(dryExitCode);
      }
      return;
    }

    if (!useJson) {
      console.log(chalk.gray(`Using repository: ${chalk.cyan(repo.name)} (${repo.url})`));
    }

    const combined: AddOneNameResult = { results: [], errors: [], installed: 0, skipped: 0 };
    for (const name of names) {
      if (names.length > 1 && !useJson) {
        console.log(chalk.bold(`\n${name}:`));
      }
      const one = await addOneName(targets, repo, name, alias, isGlobal, effectiveOptions);
      combined.results.push(...one.results);
      combined.errors.push(...one.errors);
      combined.installed += one.installed;
      combined.skipped += one.skipped;
    }

    const conflictResults = combined.results.filter(r => r.action === 'skip: conflict');
    const exitCode = combined.errors.length > 0
      ? ExitCode.GENERAL_ERROR
      : conflictResults.length > 0
        ? ExitCode.CONFLICT
        : ExitCode.SUCCESS;
    const structuredErrors = [
      ...combined.errors.map(e => ({ code: 'RUNTIME_ERROR', entry: e.entry, message: e.error, error: e.error })),
      ...conflictResults.map(r => ({ code: 'TARGET_CONFLICT', entry: r.cliName, path: r.targetPath, message: r.error ?? 'Target conflict', error: r.error ?? 'Target conflict' })),
    ];

    const recoverability = isGlobal ? await inspectSourceRecoverability(repo) : undefined;
    if (useJson) {
      emitJson({
        ok: exitCode === ExitCode.SUCCESS,
        command: `${groupName}.add`,
        group: groupName,
        dryRun: false,
        changed: combined.installed > 0,
        exitCode,
        results: combined.results,
        errors: structuredErrors,
        installed: combined.installed,
        skipped: combined.skipped,
        recoverability
      });
    } else {
      console.log(chalk.bold('\nSummary:'));
      console.log(chalk.green(`  Installed: ${combined.installed}`));
      if (combined.skipped > 0) {
        console.log(chalk.yellow(`  Skipped: ${combined.skipped}`));
      }
      if (combined.errors.length > 0) {
        console.log(chalk.red(`  Errors: ${combined.errors.length}`));
        combined.errors.forEach(e => console.log(chalk.red(`    - ${e.entry}: ${e.error}`)));
      }
      if (isGlobal) {
        const guidance = formatGlobalInstallGuidance(combined.results.flatMap(result =>
          result.targetPath ? [{ tool: result.cliName, targetPath: result.targetPath, action: result.action }] : []
        ));
        if (guidance) console.log(`\n${guidance}`);
        if (recoverability && !recoverability.recoverable) console.log(chalk.yellow(`\nWarning: ${recoverability.message}`));
      }
    }

    if (exitCode !== ExitCode.SUCCESS) {
      exitWithCode(exitCode);
    }
  } catch (error: any) {
    const code = emitCommandError(`${groupName}.add`, error, { json: Boolean(options.json || program.opts().json || isJsonMode()) });
    exitWithCode(code);
  }
}

