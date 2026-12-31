/**
 * Lightweight injectable logger for core/infra modules.
 *
 * Keeps core business logic free of raw console.* calls and guarantees
 * stdout purity when running in --json mode.
 */

import { isJsonMode } from './runtime.js';

export type LogLevel = 'log' | 'info' | 'warn' | 'error';

export interface Logger {
  log(message: string): void;
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
}

export interface LogEntry {
  level: LogLevel;
  message: string;
}

export interface MemoryLogger extends Logger {
  readonly entries: LogEntry[];
  clear(): void;
}

/**
 * Default CLI-aware logger:
 * - In normal mode: log/info/warn write to stdout, error writes to stderr.
 * - In --json mode: log/info are suppressed (stdout stays 100% clean JSON),
 *   and warn/error route to stderr.
 */
export function createDefaultLogger(
  stdout: Pick<NodeJS.WriteStream, 'write'> = process.stdout,
  stderr: Pick<NodeJS.WriteStream, 'write'> = process.stderr
): Logger {
  return {
    log(message: string): void {
      if (!isJsonMode()) {
        stdout.write(message + '\n');
      }
    },
    info(message: string): void {
      if (!isJsonMode()) {
        stdout.write(message + '\n');
      }
    },
    warn(message: string): void {
      if (isJsonMode()) {
        stderr.write(message + '\n');
      } else {
        stdout.write(message + '\n');
      }
    },
    error(message: string): void {
      stderr.write(message + '\n');
    },
  };
}

/** No-op logger for programmatic / silent callers. */
export function createSilentLogger(): Logger {
  return {
    log(): void {},
    info(): void {},
    warn(): void {},
    error(): void {},
  };
}

/** In-memory capturing logger for unit tests and inspection. */
export function createMemoryLogger(): MemoryLogger {
  const entries: LogEntry[] = [];
  return {
    entries,
    log(message: string): void {
      entries.push({ level: 'log', message });
    },
    info(message: string): void {
      entries.push({ level: 'info', message });
    },
    warn(message: string): void {
      entries.push({ level: 'warn', message });
    },
    error(message: string): void {
      entries.push({ level: 'error', message });
    },
    clear(): void {
      entries.length = 0;
    },
  };
}

let activeLogger: Logger = createDefaultLogger();

export function getLogger(override?: Logger): Logger {
  return override ?? activeLogger;
}

export function setLogger(logger: Logger): void {
  activeLogger = logger;
}

export function resetLogger(): void {
  activeLogger = createDefaultLogger();
}
