import { describe, it, expect, vi, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import {
  AisError,
  CliError,
  CliExitSignal,
  ConfigError,
  ConflictError,
  ExitCode,
  GitError,
  NotFoundError,
  UsageError,
  classifyError,
  parseLinkModeOption,
} from '../errors.js';
import { exitWithCode, failCommand, runCliAction } from '../cli/runner.js';
import { emitCommandError } from '../cli/output.js';

const REPO_ROOT = path.resolve(__dirname, '../..');

describe('Centralized typed error hierarchy & CLI runner', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps domain error subclasses to semantic exit codes 1-4', () => {
    const usage = new UsageError('bad arg', { hint: 'check --help' });
    expect(usage).toBeInstanceOf(CliError);
    expect(usage).toBeInstanceOf(AisError);
    expect(usage.exitCode).toBe(ExitCode.INVALID_USAGE);
    expect(usage.code).toBe('INVALID_USAGE');
    expect(usage.toStructured()).toEqual({ code: 'INVALID_USAGE', message: 'bad arg', hint: 'check --help' });

    const cfg = new ConfigError('bad json');
    expect(cfg.exitCode).toBe(ExitCode.INVALID_USAGE);
    expect(cfg.code).toBe('CONFIG_ERROR');

    const conflict = new ConflictError('target exists', { path: '/tmp/a', entry: 'demo' });
    expect(conflict.exitCode).toBe(ExitCode.CONFLICT);
    expect(conflict.code).toBe('TARGET_CONFLICT');
    expect(conflict.toStructured()).toMatchObject({ path: '/tmp/a', entry: 'demo' });

    const git = new GitError('fetch failed', { code: 'GIT_AUTH_ERROR' });
    expect(git.exitCode).toBe(ExitCode.GIT_ERROR);
    expect(git.code).toBe('GIT_AUTH_ERROR');

    const notFound = new NotFoundError('missing rule');
    expect(notFound.exitCode).toBe(ExitCode.GENERAL_ERROR);
    expect(notFound.code).toBe('ENTRY_NOT_FOUND');
  });

  it('preserves typed errors through classifyError and classifies raw errors accurately', () => {
    const conflict = new ConflictError('already exists');
    expect(classifyError(conflict)).toBe(conflict);

    expect(classifyError(new Error('Permission denied (publickey)')).exitCode).toBe(ExitCode.GIT_ERROR);
    expect(classifyError(new Error('No repository configured')).exitCode).toBe(ExitCode.INVALID_USAGE);
    expect(classifyError(new Error('Target already exists. Use --force')).exitCode).toBe(ExitCode.CONFLICT);
    expect(classifyError(new Error('unexpected failure')).exitCode).toBe(ExitCode.GENERAL_ERROR);
  });

  it('validates --link-mode values and rejects invalid ones with exit code 2', () => {
    expect(parseLinkModeOption(undefined)).toBeUndefined();
    expect(parseLinkModeOption('')).toBeUndefined();
    expect(parseLinkModeOption('auto')).toBe('auto');
    expect(parseLinkModeOption('copy')).toBe('copy');
    expect(parseLinkModeOption('hardlink')).toBe('hardlink');
    try {
      parseLinkModeOption('bogus');
      expect.unreachable('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(CliError);
      expect((err as CliError).exitCode).toBe(ExitCode.INVALID_USAGE);
    }
  });

  it('exitWithCode, failCommand, and runCliAction propagate CliExitSignal without calling process.exit', async () => {
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation((() => {
      throw new Error('process.exit must not be called');
    }) as never);
    const stdoutSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(() => exitWithCode(ExitCode.CONFLICT)).toThrow(CliExitSignal);

    try {
      failCommand('test.cmd', new UsageError('bad flag'), { json: true });
      expect.unreachable('should have thrown CliExitSignal');
    } catch (err) {
      expect(err).toBeInstanceOf(CliExitSignal);
      expect((err as CliExitSignal).exitCode).toBe(ExitCode.INVALID_USAGE);
    }

    const wrapped = runCliAction('test.action', async () => {
      throw new ConflictError('boom');
    }, { json: () => true });

    await expect(wrapped()).rejects.toMatchObject({ name: 'CliExitSignal', exitCode: ExitCode.CONFLICT });

    const passthrough = runCliAction('test.pass', async () => {
      exitWithCode(ExitCode.GIT_ERROR);
    });
    await expect(passthrough()).rejects.toMatchObject({ name: 'CliExitSignal', exitCode: ExitCode.GIT_ERROR });

    expect(exitSpy).not.toHaveBeenCalled();
    expect(stdoutSpy).toHaveBeenCalled();
  });

  it('emitCommandError rethrows CliExitSignal in both human-readable and JSON output modes', () => {
    const stderrSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const stdoutSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    for (const json of [false, true]) {
      try {
        emitCommandError('install', new CliExitSignal(ExitCode.CONFLICT), { json });
        expect.unreachable('should have rethrown CliExitSignal');
      } catch (err) {
        expect(err).toBeInstanceOf(CliExitSignal);
        expect((err as CliExitSignal).exitCode).toBe(ExitCode.CONFLICT);
      }
    }

    expect(stderrSpy).not.toHaveBeenCalled();
    expect(stdoutSpy).not.toHaveBeenCalled();
  });

  it('scripts/check-architecture.mjs passes with 0 cycles, 0 layer violations, and single exit boundary', () => {
    const out = execFileSync(process.execPath, [path.join(REPO_ROOT, 'scripts/check-architecture.mjs')], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    });
    expect(out).toContain('Architecture check OK');
    expect(out).toContain('0 cycles');
    expect(out).toContain('0 layer violations');
  });
});
