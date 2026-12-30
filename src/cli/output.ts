/**
 * Unified JSON output and stderr log routing for AI-Agent-safe CLI execution.
 */

import chalk from 'chalk';
import { classifyError, CliError, ExitCode, ExitCodeValue, StructuredError } from './errors.js';
import { isJsonMode } from './runtime.js';

export interface ActionPlanItem {
  op: 'link' | 'unlink' | 'write-config' | 'ignore' | 'clone' | 'pull' | 'commit' | 'mkdir' | 'skip' | 'conflict' | 'error';
  tool?: string;
  subtype?: string;
  entry?: string;
  sourcePath?: string;
  targetPath?: string;
  status: 'will-do' | 'done' | 'noop' | 'skip' | 'conflict' | 'error';
  reason?: string;
}

/**
 * Write a structured JSON payload to stdout.
 * Uses console.log so existing unit tests spying on console.log remain compatible,
 * while guaranteeing stdout contains only valid JSON when combined with runWithJsonOutput.
 */
export function emitJson(payload: Record<string, unknown>): void {
  console.log(JSON.stringify(payload, null, 2));
}

/**
 * Execute an async function while routing incidental console.log/warn/error calls
 * to process.stderr so stdout remains 100% clean for JSON output.
 * Unlike withSilencedConsole, errors and warnings are preserved on stderr rather than lost.
 */
export async function runWithStderrLogs<T>(
  fn: () => Promise<T>,
  options: { silent?: boolean } = {}
): Promise<T> {
  const originalLog = console.log;
  const originalWarn = console.warn;
  const originalError = console.error;

  const forward = (...args: unknown[]) => {
    if (options.silent) return;
    const text = args
      .map(arg => (typeof arg === 'string' ? arg : JSON.stringify(arg)))
      .join(' ');
    process.stderr.write(text + '\n');
  };

  console.log = forward;
  console.warn = forward;
  console.error = forward;

  try {
    return await fn();
  } finally {
    console.log = originalLog;
    console.warn = originalWarn;
    console.error = originalError;
  }
}

/**
 * Emit a structured error in JSON mode (to stdout) or human-readable format (to stderr)
 * and return the semantic exit code.
 */
export function emitCommandError(
  command: string,
  error: unknown,
  options: { json?: boolean; extra?: Record<string, unknown> } = {}
): ExitCodeValue {
  const cliError: CliError = classifyError(error);
  const structured: StructuredError = cliError.toStructured();
  const useJson = Boolean(options.json || isJsonMode());

  if (useJson) {
    emitJson({
      ok: false,
      command,
      exitCode: cliError.exitCode,
      ...(options.extra ?? {}),
      errors: [structured],
    });
  } else {
    console.error(chalk.red(`Error [${cliError.code}]: ${cliError.message}`));
    if (cliError.hint) {
      console.error(chalk.yellow(`Hint: ${cliError.hint}`));
    }
    if (cliError.next && cliError.next.length > 0) {
      console.error(chalk.gray(`Next: ${cliError.next.join('  |  ')}`));
    }
  }

  return cliError.exitCode;
}

/**
 * Determine the exit code for a batch operation with errors and/or conflicts.
 */
export function resolveBatchExitCode(options: {
  hasConflicts?: boolean;
  errors?: Array<{ error: string; code?: string }>;
}): ExitCodeValue {
  if (options.errors && options.errors.length > 0) {
    const first = classifyError(new Error(options.errors[0].error));
    if (first.exitCode === ExitCode.GIT_ERROR) return ExitCode.GIT_ERROR;
    if (first.exitCode === ExitCode.CONFLICT) return ExitCode.CONFLICT;
    return ExitCode.GENERAL_ERROR;
  }
  if (options.hasConflicts) {
    return ExitCode.CONFLICT;
  }
  return ExitCode.SUCCESS;
}
