/**
 * Global CLI runtime flags and non-interactive / TTY safety helpers.
 */

import { CliError, ExitCode } from './errors.js';

export interface RuntimeOptions {
  json?: boolean;
  noInput?: boolean;
  yes?: boolean;
}

interface RuntimeState {
  json: boolean;
  noInput: boolean;
  yes: boolean;
}

const state: RuntimeState = {
  json: false,
  noInput: false,
  yes: false,
};

function isTruthyEnv(value: string | undefined): boolean {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return normalized === '1' || normalized === 'true' || normalized === 'yes';
}

/**
 * Initialize runtime flags from raw argv early (before Commander finishes parsing),
 * so error handlers, completion prompts, and Commander output hooks know immediately
 * whether --json / --no-input / --yes were passed.
 */
export function initRuntimeFromArgv(argv: readonly string[] = process.argv): void {
  const hasJson = argv.includes('--json');
  const hasNoInput = argv.includes('--no-input') || argv.includes('--non-interactive');
  const hasYes = argv.includes('--yes') || argv.includes('-y');

  state.json = hasJson;
  state.noInput = hasNoInput || hasJson;
  state.yes = hasYes;
}

export function configureRuntime(options: RuntimeOptions): void {
  if (options.json !== undefined) {
    state.json = Boolean(options.json);
    if (state.json) {
      state.noInput = true;
    }
  }
  if (options.noInput !== undefined) {
    state.noInput = Boolean(options.noInput) || state.json;
  }
  if (options.yes !== undefined) {
    state.yes = Boolean(options.yes);
  }
}

export function resetRuntimeForTests(): void {
  state.json = false;
  state.noInput = false;
  state.yes = false;
}

export function isJsonMode(): boolean {
  return state.json;
}

export function isYesMode(): boolean {
  return state.yes;
}

/**
 * Returns true when interactive stdin prompting is disallowed:
 * - --no-input / --non-interactive was passed
 * - --json was passed (--json implies --no-input)
 * - CI=true/1 or AIS_NO_INPUT=true/1
 * - stdin or stdout is not a TTY (unless AIS_FORCE_INTERACTIVE=true for tests)
 */
export function isNonInteractive(env: NodeJS.ProcessEnv = process.env): boolean {
  if (state.noInput || state.json) {
    return true;
  }
  if (isTruthyEnv(env.CI) || isTruthyEnv(env.AIS_NO_INPUT)) {
    return true;
  }
  if (env.AIS_FORCE_INTERACTIVE === 'true') {
    return false;
  }
  return !(process.stdin.isTTY === true && process.stdout.isTTY === true);
}

/**
 * Guard any interactive prompt so non-interactive / non-TTY runs fail fast
 * with exit code 2 (INVALID_USAGE / NEEDS_INPUT) instead of hanging on stdin.
 */
export function assertInteractive(actionDescription: string, nextCommands: string[] = []): void {
  if (isNonInteractive()) {
    throw new CliError(
      `Interactive input required for ${actionDescription}, but CLI is running in non-interactive mode.`,
      {
        code: 'NEEDS_INPUT',
        exitCode: ExitCode.INVALID_USAGE,
        hint: 'Run in an interactive TTY without --no-input/--json, or omit -i/--interactive.',
        next: nextCommands,
      }
    );
  }
}

/**
 * Environment variables for git subprocesses.
 * Disables interactive credential prompts when running non-interactively.
 */
export function getGitEnv(baseEnv: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  if (!isNonInteractive(baseEnv)) {
    return baseEnv;
  }
  return {
    ...baseEnv,
    GIT_TERMINAL_PROMPT: '0',
    GCM_INTERACTIVE: 'never',
  };
}
