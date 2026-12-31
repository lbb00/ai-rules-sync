import { isValidLinkMode } from './dotany/link-strategy.js';
import type { LinkMode } from './dotany/types.js';
/**
 * Semantic exit codes and structured CLI error classification.
 *
 * Exit code contract:
 *   0 - Success (including idempotent no-op and successful dry-run)
 *   1 - General / runtime error (unexpected FS/runtime error, doctor missing/stale)
 *   2 - Invalid usage, bad configuration, unsupported schema version, or needs-input in non-interactive mode
 *   3 - Target conflict (real file/dir exists at symlink target, init conflict without --force, doctor conflict)
 *   4 - Git / authentication / remote network error
 */

export const ExitCode = {
  SUCCESS: 0,
  GENERAL_ERROR: 1,
  INVALID_USAGE: 2,
  CONFLICT: 3,
  GIT_ERROR: 4,
} as const;

export type ExitCodeValue = (typeof ExitCode)[keyof typeof ExitCode];

export const EXIT_CODES_SPEC: ReadonlyArray<{
  code: ExitCodeValue;
  name: string;
  description: string;
}> = [
  {
    code: ExitCode.SUCCESS,
    name: 'SUCCESS',
    description: 'Command succeeded (including idempotent no-op and successful --dry-run).',
  },
  {
    code: ExitCode.GENERAL_ERROR,
    name: 'GENERAL_ERROR',
    description: 'General runtime error or non-conflict doctor issue (missing/stale).',
  },
  {
    code: ExitCode.INVALID_USAGE,
    name: 'INVALID_USAGE',
    description: 'Invalid CLI arguments/options, unknown tool/profile, malformed/unsupported config, or interactive prompt required in non-interactive mode.',
  },
  {
    code: ExitCode.CONFLICT,
    name: 'CONFLICT',
    description: 'Target conflict (real file/directory at symlink path, existing file without --force, or doctor conflict).',
  },
  {
    code: ExitCode.GIT_ERROR,
    name: 'GIT_ERROR',
    description: 'Git operation, authentication, or remote network failure.',
  },
];

export type ErrorCode =
  | 'INVALID_USAGE'
  | 'NEEDS_INPUT'
  | 'CONFIG_ERROR'
  | 'CONFIG_VERSION_UNSUPPORTED'
  | 'NO_REPO_CONFIGURED'
  | 'REPO_NOT_FOUND'
  | 'UNKNOWN_TOOL'
  | 'UNKNOWN_PROFILE'
  | 'ENTRY_NOT_FOUND'
  | 'TARGET_CONFLICT'
  | 'INIT_CONFLICT'
  | 'IMPORT_CONFLICT'
  | 'GIT_AUTH_ERROR'
  | 'GIT_ERROR'
  | 'DOCTOR_FAILED'
  | 'PARTIAL_FAILURE'
  | 'PLUGIN_ABORTED'
  | 'PLUGIN_ERROR'
  | 'RUNTIME_ERROR';

export interface StructuredError {
  code: ErrorCode;
  message: string;
  hint?: string;
  next?: string[];
  path?: string;
  entry?: string;
}

export interface CliErrorOptions {
  code: ErrorCode;
  exitCode: ExitCodeValue;
  hint?: string;
  next?: string[];
  path?: string;
  entry?: string;
  cause?: unknown;
}

export class CliError extends Error {
  readonly code: ErrorCode;
  readonly exitCode: ExitCodeValue;
  readonly hint?: string;
  readonly next?: string[];
  readonly path?: string;
  readonly entry?: string;

  constructor(message: string, options: CliErrorOptions) {
    super(message);
    this.name = 'CliError';
    this.code = options.code;
    this.exitCode = options.exitCode;
    this.hint = options.hint;
    this.next = options.next;
    this.path = options.path;
    this.entry = options.entry;
    if (options.cause !== undefined) {
      (this as { cause?: unknown }).cause = options.cause;
    }
  }

  toStructured(): StructuredError {
    return {
      code: this.code,
      message: this.message,
      ...(this.hint ? { hint: this.hint } : {}),
      ...(this.next && this.next.length > 0 ? { next: this.next } : {}),
      ...(this.path ? { path: this.path } : {}),
      ...(this.entry ? { entry: this.entry } : {}),
    };
  }
}


export class PluginError extends CliError {
  constructor(message: string, options?: Partial<CliErrorOptions>) {
    super(message, {
      code: options?.code ?? 'PLUGIN_ERROR',
      exitCode: options?.exitCode ?? ExitCode.GENERAL_ERROR,
      hint: options?.hint,
      next: options?.next,
      path: options?.path,
      entry: options?.entry,
      cause: options?.cause,
    });
    this.name = 'PluginError';
  }
}

/**
 * Classify an arbitrary thrown value into a structured CliError with semantic exit code.
 */
export function classifyError(error: unknown): CliError {
  if (error instanceof CliError) {
    return error;
  }

  const rawMessage = error instanceof Error ? error.message : String(error ?? 'Unknown error');
  const msg = rawMessage.trim();
  const lower = msg.toLowerCase();

  // Commander errors (when exitOverride is used)
  const cmdCode = (error as { code?: string })?.code;
  if (typeof cmdCode === 'string' && cmdCode.startsWith('commander.')) {
    return new CliError(msg, {
      code: 'INVALID_USAGE',
      exitCode: ExitCode.INVALID_USAGE,
      hint: 'Check command syntax and option names.',
      next: ['ais --help', 'ais schema'],
      cause: error,
    });
  }

  // Config schema version / JSON parse errors -> exit 2
  if (lower.includes('config version') || lower.includes('invalid config version')) {
    return new CliError(msg, {
      code: 'CONFIG_VERSION_UNSUPPORTED',
      exitCode: ExitCode.INVALID_USAGE,
      hint: 'Upgrade ai-rules-sync or check the "version" field in your config file.',
      next: ['ais env --json', 'ais status --json'],
      cause: error,
    });
  }
  if (lower.startsWith('failed to read ') && (lower.includes('.json') || lower.includes('json'))) {
    return new CliError(msg, {
      code: 'CONFIG_ERROR',
      exitCode: ExitCode.INVALID_USAGE,
      hint: 'Fix the JSON syntax error in the configuration file.',
      next: ['ais env --json'],
      cause: error,
    });
  }

  // Git / auth / remote failures -> exit 4
  if (
    lower.includes('authentication failed') ||
    lower.includes('terminal prompts disabled') ||
    lower.includes('could not read username') ||
    lower.includes('permission denied (publickey)') ||
    lower.includes('host key verification failed')
  ) {
    return new CliError(msg, {
      code: 'GIT_AUTH_ERROR',
      exitCode: ExitCode.GIT_ERROR,
      hint: 'Configure SSH keys, a credential helper, or a non-interactive git token.',
      next: ['ais env --json', 'ais doctor --remote --json'],
      cause: error,
    });
  }
  if (
    lower.includes('git ') &&
    (lower.includes('failed') ||
      lower.includes('fatal:') ||
      lower.includes('unable to access') ||
      lower.includes('could not resolve host') ||
      lower.includes('repository not found'))
  ) {
    return new CliError(msg, {
      code: 'GIT_ERROR',
      exitCode: ExitCode.GIT_ERROR,
      hint: 'Verify repository URL, network connectivity, and git credentials.',
      next: ['ais check --json', 'ais doctor --remote --json'],
      cause: error,
    });
  }

  // Conflicts -> exit 3
  if (
    lower.includes('already exists in rules repository') ||
    lower.includes('already exists. use --force') ||
    lower.includes('already exists at ') && (lower.includes('not overwritten') || lower.includes('use --force') || lower.includes('not a symlink')) ||
    lower.includes('is a real file/directory') ||
    lower.includes('already exists in configuration')
  ) {
    return new CliError(msg, {
      code: lower.includes('ai-rules-sync.json') ? 'INIT_CONFLICT' : 'TARGET_CONFLICT',
      exitCode: ExitCode.CONFLICT,
      hint: 'Resolve the conflict manually or pass --force where supported.',
      next: ['ais doctor --json'],
      cause: error,
    });
  }

  // Usage / validation / unknown tool / unknown profile / missing required repo -> exit 2
  if (
    lower.includes('unknown tool') ||
    lower.includes('has no adapter for the') ||
    lower.includes('needs a target: pass --tools') ||
    lower.includes('mutually exclusive') ||
    lower.includes('cannot use both') ||
    lower.includes('invalid format') ||
    lower.includes('needs at least one') ||
    lower.includes('alias is only supported') ||
    lower.includes('unknown shell') ||
    lower.includes('please specify a shell') ||
    lower.includes('please provide a git repository')
  ) {
    return new CliError(msg, {
      code: lower.includes('unknown tool') ? 'UNKNOWN_TOOL' : 'INVALID_USAGE',
      exitCode: ExitCode.INVALID_USAGE,
      hint: 'Run "ais schema" or "ais --help" to inspect valid arguments and tools.',
      next: ['ais schema', 'ais --help'],
      cause: error,
    });
  }
  if (lower.includes('profile "') && lower.includes('not found')) {
    return new CliError(msg, {
      code: 'UNKNOWN_PROFILE',
      exitCode: ExitCode.INVALID_USAGE,
      hint: 'List or create tool profiles with "ais config profile".',
      next: ['ais config profile list --json'],
      cause: error,
    });
  }
  if (lower.includes('no repository configured')) {
    return new CliError(msg, {
      code: 'NO_REPO_CONFIGURED',
      exitCode: ExitCode.INVALID_USAGE,
      hint: 'Configure a rules repository first or pass -t <repo>.',
      next: ['ais use <git-url-or-path>'],
      cause: error,
    });
  }
  if (lower.includes('repository "') && lower.includes('not found')) {
    return new CliError(msg, {
      code: 'REPO_NOT_FOUND',
      exitCode: ExitCode.INVALID_USAGE,
      hint: 'Check configured repositories with "ais list --json".',
      next: ['ais list --json'],
      cause: error,
    });
  }

  return new CliError(msg, {
    code: 'RUNTIME_ERROR',
    exitCode: ExitCode.GENERAL_ERROR,
    cause: error,
  });
}

export const LINK_MODE_VALUES: readonly LinkMode[] = ['auto', 'symlink', 'junction', 'hardlink', 'copy'] as const;

export function parseLinkModeOption(value: unknown): LinkMode | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'string' && isValidLinkMode(value)) return value;
  throw new CliError(
    `Invalid --link-mode "${String(value)}". Expected one of: ${LINK_MODE_VALUES.join(', ')}.`,
    {
      code: 'INVALID_USAGE',
      exitCode: ExitCode.INVALID_USAGE,
      hint: `Pass --link-mode with one of: ${LINK_MODE_VALUES.join(', ')}.`,
    }
  );
}

/** Alias for the canonical typed error base class. */
export { CliError as AisError };

export class UsageError extends CliError {
  constructor(message: string, options: Omit<CliErrorOptions, 'code' | 'exitCode'> & { code?: ErrorCode } = {}) {
    super(message, { ...options, code: options.code ?? 'INVALID_USAGE', exitCode: ExitCode.INVALID_USAGE });
    this.name = 'UsageError';
  }
}

export class ConfigError extends CliError {
  constructor(message: string, options: Omit<CliErrorOptions, 'code' | 'exitCode'> & { code?: ErrorCode } = {}) {
    super(message, { ...options, code: options.code ?? 'CONFIG_ERROR', exitCode: ExitCode.INVALID_USAGE });
    this.name = 'ConfigError';
  }
}

export class ConflictError extends CliError {
  constructor(message: string, options: Omit<CliErrorOptions, 'code' | 'exitCode'> & { code?: ErrorCode } = {}) {
    super(message, { ...options, code: options.code ?? 'TARGET_CONFLICT', exitCode: ExitCode.CONFLICT });
    this.name = 'ConflictError';
  }
}

export class GitError extends CliError {
  constructor(message: string, options: Omit<CliErrorOptions, 'code' | 'exitCode'> & { code?: ErrorCode } = {}) {
    super(message, { ...options, code: options.code ?? 'GIT_ERROR', exitCode: ExitCode.GIT_ERROR });
    this.name = 'GitError';
  }
}

export class NotFoundError extends CliError {
  constructor(message: string, options: Omit<CliErrorOptions, 'code' | 'exitCode'> & { code?: ErrorCode } = {}) {
    super(message, { ...options, code: options.code ?? 'ENTRY_NOT_FOUND', exitCode: ExitCode.GENERAL_ERROR });
    this.name = 'NotFoundError';
  }
}

/**
 * Internal control-flow signal thrown by CLI action handlers so only the
 * top-level entrypoint (src/index.ts) calls process.exit().
 */
export class CliExitSignal extends Error {
  readonly exitCode: number;
  constructor(exitCode: number) {
    super(`CLI exit with code ${exitCode}`);
    this.name = 'CliExitSignal';
    this.exitCode = exitCode;
  }
}
