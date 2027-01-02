import type { Command } from 'commander';
import chalk from 'chalk';
import { CliError, ExitCode, type ExitCodeValue } from '../errors.js';
import type { InstallReport } from '../commands/install.js';
import type { AddAllResult } from '../commands/add-all.js';
import { parseSourceDirParams } from './source-dir-parser.js';
import { emitJson, runWithStderrLogs } from './output.js';
import { exitWithCode } from './runner.js';

function collectValues(value: string, previous: string[]): string[] {
  return previous ? previous.concat([value]) : [value];
}

export async function runRespectingJson<T>(useJson: boolean, fn: () => Promise<T>): Promise<T> {
  return useJson ? runWithStderrLogs(fn) : fn();
}

export function parseSourceDirOption(
  raw: string[] | undefined,
  tool?: string,
  subtype?: string,
): ReturnType<typeof parseSourceDirParams> | undefined {
  if (!raw || raw.length === 0) return undefined;
  try {
    return parseSourceDirParams(raw, tool, subtype);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    throw new CliError(`Error parsing --source-dir: ${msg}`, {
      code: 'INVALID_USAGE',
      exitCode: ExitCode.INVALID_USAGE,
    });
  }
}

function resolveAddAllExitCode(result: Pick<AddAllResult, 'errors' | 'conflicts'>): ExitCodeValue {
  if (result.errors.length > 0) return ExitCode.GENERAL_ERROR;
  if (result.conflicts.length > 0) return ExitCode.CONFLICT;
  return ExitCode.SUCCESS;
}

function printAddAllSummary(result: AddAllResult, quiet?: boolean): void {
  if (quiet) return;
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
    result.errors.forEach(e => console.log(chalk.red(`    - ${e.entry}: ${e.error}`)));
  }
}

export function finalizeInstallReport(params: {
  command: string;
  report: InstallReport;
  dryRun?: boolean;
  scope: 'user' | 'project';
  useJson: boolean;
  extra?: Record<string, unknown>;
}): void {
  const { command, report, dryRun, scope, useJson, extra } = params;
  const exitCode = report.errors.length > 0
    ? ExitCode.GENERAL_ERROR
    : report.conflicts.length > 0
      ? ExitCode.CONFLICT
      : ExitCode.SUCCESS;
  if (useJson) {
    emitJson({
      ok: exitCode === ExitCode.SUCCESS,
      command,
      dryRun: Boolean(dryRun),
      changed: report.linked > 0,
      exitCode,
      ...extra,
      scope,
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
  if (exitCode !== ExitCode.SUCCESS) {
    exitWithCode(exitCode);
  }
}

export function finalizeAddAllResult(params: {
  command: string;
  result: AddAllResult;
  dryRun?: boolean;
  quiet?: boolean;
  useJson: boolean;
  extra?: Record<string, unknown>;
}): void {
  const { command, result, dryRun, quiet, useJson, extra } = params;
  const exitCode = resolveAddAllExitCode(result);
  if (useJson) {
    emitJson({
      ok: exitCode === ExitCode.SUCCESS,
      command,
      dryRun: Boolean(dryRun),
      changed: result.installed > 0,
      exitCode,
      ...extra,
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
    printAddAllSummary(result, quiet);
  }
  if (exitCode !== ExitCode.SUCCESS) {
    exitWithCode(exitCode);
  }
}

export function addAddAllOptions(cmd: Command): Command {
  return cmd
    .option('--dry-run', 'Preview without making changes')
    .option('-f, --force', 'Overwrite existing entries')
    .option('-i, --interactive', 'Prompt for each entry (requires TTY)')
    .option('-l, --local', 'Add to ai-rules-sync.local.json')
    .option('--skip-existing', 'Skip entries already in config')
    .option('--quiet', 'Minimal output')
    .option('--json', 'Output result as JSON')
    .option('-s, --source-dir <path>', 'Custom source directory (can be repeated)', collectValues);
}
