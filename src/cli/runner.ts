import { CliExitSignal, type ExitCodeValue } from '../errors.js';
import { emitCommandError } from './output.js';

/**
 * Signal a clean exit code back to the top-level CLI entrypoint (src/index.ts).
 * Keeps process.exit() confined to a single boundary.
 */
export function exitWithCode(code: number): never {
  throw new CliExitSignal(code);
}

/**
 * Emit a structured CLI error (JSON or human-readable) and signal the semantic exit code.
 */
export function failCommand(
  commandName: string,
  error: unknown,
  options?: { json?: boolean; extra?: Record<string, unknown> },
): never {
  const code = emitCommandError(commandName, error, options);
  throw new CliExitSignal(code);
}

/**
 * Wrap a Commander action handler so uncaught errors emit a structured error envelope
 * and propagate a CliExitSignal to the single top-level exit boundary.
 */
export function runCliAction<TArgs extends unknown[]>(
  commandName: string,
  fn: (...args: TArgs) => Promise<void> | void,
  options?: { json?: () => boolean },
): (...args: TArgs) => Promise<void> {
  return async (...args: TArgs) => {
    try {
      await fn(...args);
    } catch (error) {
      if (error instanceof CliExitSignal) {
        throw error;
      }
      failCommand(commandName, error, { json: options?.json?.() });
    }
  };
}
