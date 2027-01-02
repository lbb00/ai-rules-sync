import os from 'os';
import chalk from 'chalk';
import { exitWithCode } from '../runner.js';
import { SyncAdapter } from '../../adapters/types.js';
import { cliNameForTool } from '../../adapters/cli-groups.js';
import { handleRemove } from '../../commands/handlers.js';
import { ConflictError, ExitCode, PluginError } from '../errors.js';
import { emitCommandError, emitJson } from '../output.js';
import { isJsonMode } from '../runtime.js';
import {
  resolveConfiguredScopeAdapters,
  runQuietly,
} from './scope.js';

export interface RemoveCmdOptions {
  tools?: string[];
  all?: boolean;
  profile?: string;
  global?: boolean;
  user?: boolean;
  dryRun?: boolean;
  json?: boolean;
}

interface RemoveOneNameResult {
  results: Array<{ tool: string; cliName: string; removed: boolean; removedFrom: string[]; error?: string }>;
  errors: Array<{ entry: string; error: string; code?: string; path?: string }>;
  removed: number;
  skipped: number;
}

/** Runs `remove` for a single entry name against an already-resolved target list. Split out from runRemove so a comma-separated name list can call it once per name and combine the results — mirrors addOneName/runAdd. */
async function removeOneName(
  targets: SyncAdapter[],
  name: string,
  isGlobal: boolean,
  projectPath: string,
  options: RemoveCmdOptions
): Promise<RemoveOneNameResult> {
  const results: RemoveOneNameResult['results'] = [];
  const errors: RemoveOneNameResult['errors'] = [];
  let removed = 0;
  let skipped = 0;

  for (const adapter of targets) {
    const cliName = cliNameForTool(adapter.tool);
    try {
      const run = () => handleRemove(adapter, projectPath, name, isGlobal, { dryRun: options.dryRun });
      const result = options.json ? await runQuietly(run) : await run();
      if (result.removedFrom.length > 0) {
        removed++;
      } else {
        skipped++;
      }
      results.push({ tool: adapter.tool, cliName, removed: result.removedFrom.length > 0, removedFrom: result.removedFrom });
    } catch (error: any) {
      if (error instanceof PluginError) throw error;
      const isConflict = error instanceof ConflictError;
      errors.push({
        entry: `${cliName}/${name}`,
        error: error.message,
        code: isConflict ? 'TARGET_CONFLICT' : 'RUNTIME_ERROR',
        ...(isConflict && error.path ? { path: error.path } : {}),
      });
      results.push({ tool: adapter.tool, cliName, removed: false, removedFrom: [], error: error.message });
      if (!options.json) {
        console.error(chalk.red(`${cliName}: ${error.message}`));
      }
    }
  }

  return { results, errors, removed, skipped };
}

export async function runRemove(
  groupName: string,
  groupMembers: SyncAdapter[],
  aliasArg: string,
  options: RemoveCmdOptions
): Promise<void> {
  try {
    // "ais skills remove a,b,c --tools ..." — same comma-list convention as add.
    const names = aliasArg.split(',').map(n => n.trim()).filter(Boolean);
    if (names.length === 0) {
      throw new Error(`"ais ${groupName} remove" needs at least one entry name.`);
    }

    const isGlobal = !!(options.global || options.user);
    const targets = await resolveConfiguredScopeAdapters(groupName, groupMembers, options, {
      verb: 'remove',
      args: [names[0]]
    });
    const projectPath = isGlobal ? os.homedir() : process.cwd();

    const useJson = Boolean(options.json || isJsonMode());
    const effectiveOptions: RemoveCmdOptions = { ...options, json: useJson };
    const combined: RemoveOneNameResult = { results: [], errors: [], removed: 0, skipped: 0 };
    for (const name of names) {
      if (names.length > 1 && !useJson) {
        console.log(chalk.bold(`\n${name}:`));
      }
      const one = await removeOneName(targets, name, isGlobal, projectPath, effectiveOptions);
      combined.results.push(...one.results);
      combined.errors.push(...one.errors);
      combined.removed += one.removed;
      combined.skipped += one.skipped;
    }
    const hasGeneralErrors = combined.errors.some(e => e.code !== 'TARGET_CONFLICT');
    const exitCode = hasGeneralErrors
      ? ExitCode.GENERAL_ERROR
      : combined.errors.length > 0
        ? ExitCode.CONFLICT
        : ExitCode.SUCCESS;
    if (useJson) {
      emitJson({
        ok: exitCode === ExitCode.SUCCESS,
        command: `${groupName}.remove`,
        group: groupName,
        dryRun: !!options.dryRun,
        changed: combined.removed > 0,
        exitCode,
        results: combined.results,
        errors: combined.errors.map(e => ({ code: e.code ?? 'RUNTIME_ERROR', entry: e.entry, message: e.error, error: e.error, ...(e.path ? { path: e.path } : {}) })),
        removed: combined.removed,
        skipped: combined.skipped
      });
    } else if (!options.dryRun) {
      console.log(chalk.bold('\nSummary:'));
      console.log(chalk.green(`  Removed: ${combined.removed}`));
      if (combined.skipped > 0) {
        console.log(chalk.yellow(`  Not found: ${combined.skipped}`));
      }
      if (combined.errors.length > 0) {
        console.log(chalk.red(`  Errors: ${combined.errors.length}`));
        combined.errors.forEach(e => console.log(chalk.red(`    - ${e.entry}: ${e.error}`)));
      }
    }

    if (exitCode !== ExitCode.SUCCESS) {
      exitWithCode(exitCode);
    }
  } catch (error: any) {
    const code = emitCommandError(`${groupName}.remove`, error, { json: Boolean(options.json || isJsonMode()) });
    exitWithCode(code);
  }
}

