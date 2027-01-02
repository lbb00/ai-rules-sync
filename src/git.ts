import path from 'path';
import { execa } from 'execa';
import fs from 'fs-extra';
import { RepoConfig } from './config.js';
import { getGitEnv, isJsonMode } from './runtime.js';
import { CliError, ExitCode } from './errors.js';
import { getLogger, type Logger } from './logger.js';

/**
 * Check if a repo config refers to a local path (not a remote URL).
 */
export function isLocalRepo(repo: RepoConfig): boolean {
  const u = repo.url;
  return !u.includes('://') && !u.includes('git@') && (path.isAbsolute(u) || u.startsWith('~'));
}

/**
 * Strip credentials from URL for portable storage (e.g. https://token@host -> https://host).
 */
export function stripUrlCredentials(url: string): string {
  try {
    if (url.includes('@') && (url.startsWith('http://') || url.startsWith('https://'))) {
      const match = url.match(/^(https?:\/\/)([^@]+@)?(.+)$/);
      if (match) return match[1] + match[3];
    }
    if (url.startsWith('git@')) return url;
    return url;
  } catch {
    return url;
  }
}

/**
 * Get the remote origin URL from a git repository, if any.
 * Returns URL with credentials stripped for portable config storage.
 */
export async function getRemoteUrl(repoPath: string): Promise<string | undefined> {
  try {
    const result = await execa('git', ['remote', 'get-url', 'origin'], { cwd: repoPath, env: getGitEnv() });
    const url = result.stdout.trim() || undefined;
    return url ? stripUrlCredentials(url) : undefined;
  } catch {
    return undefined;
  }
}

export async function runGitStreaming(args: string[], cwd: string): Promise<void> {
  const env = getGitEnv();
  if (isJsonMode()) {
    // Keep stdout 100% clean for JSON output; capture output and forward stderr
    try {
      const res = await execa('git', args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
      if (res?.stderr) process.stderr.write(res.stderr + (res.stderr.endsWith('\n') ? '' : '\n'));
    } catch (error: any) {
      const detail = error?.stderr?.trim() || error?.shortMessage || error?.message || 'Git command failed';
      throw new CliError(`Git command failed (git ${args.join(' ')}): ${detail}`, {
        code: /auth|username|terminal prompts|publickey/i.test(detail) ? 'GIT_AUTH_ERROR' : 'GIT_ERROR',
        exitCode: ExitCode.GIT_ERROR,
        hint: 'Check repository URL, git credentials, and network connectivity.',
        next: ['ais doctor --remote --json'],
        cause: error,
      });
    }
    return;
  }

  try {
    await execa('git', args, { cwd, env, stdio: 'inherit' });
  } catch (error: any) {
    const detail = error?.stderr?.trim() || error?.shortMessage || error?.message || 'Git command failed';
    throw new CliError(`Git command failed (git ${args.join(' ')}): ${detail}`, {
      code: /auth|username|terminal prompts|publickey/i.test(detail) ? 'GIT_AUTH_ERROR' : 'GIT_ERROR',
      exitCode: ExitCode.GIT_ERROR,
      hint: 'Check repository URL, git credentials, and network connectivity.',
      next: ['ais doctor --remote --json'],
      cause: error,
    });
  }
}

export async function cloneOrUpdateRepo(repo: RepoConfig, logger?: Logger) {
  const log = getLogger(logger);
  const repoDir = repo.path;
  const repoUrl = repo.url;
  const env = getGitEnv();

  // Local path repo: path already exists, no clone needed
  if (isLocalRepo(repo)) {
    if (!(await fs.pathExists(repoDir))) {
      throw new Error(`Local repository path does not exist: ${repoDir}`);
    }
    const isGit = await fs.pathExists(`${repoDir}/.git`);
    if (isGit) {
      try {
        await execa('git', ['rev-parse', '--abbrev-ref', '@{u}'], { cwd: repoDir, env });
        log.info(`Updating rules repository (${repo.name})...`);
        await runGitStreaming(['pull'], repoDir);
      } catch {
        // No upstream configured, skip pull
      }
    }
    return;
  }

  if (await fs.pathExists(repoDir)) {
    const isGit = await fs.pathExists(`${repoDir}/.git`);
    if (isGit) {
      try {
        await execa('git', ['rev-parse', '--abbrev-ref', '@{u}'], { cwd: repoDir, env });
        log.info(`Updating cursor rules repository (${repo.name})...`);
        await runGitStreaming(['pull'], repoDir);
      } catch {
        // No upstream or pull failed (e.g. local symlink to unpublished repo)
      }
    } else {
      await fs.remove(repoDir);
      await clone(repoUrl, repoDir, log);
    }
  } else {
    await clone(repoUrl, repoDir, log);
  }
}

async function clone(url: string, dir: string, logger?: Logger) {
  getLogger(logger).info(`Cloning ${url}...`);
  await fs.ensureDir(dir);
  await runGitStreaming(['clone', url, '.'], dir);
}

export async function runGitCommand(args: string[], repoPath: string) {
  if (!await fs.pathExists(repoPath)) {
    throw new Error('Cursor rules repository not found at ' + repoPath);
  }

  await runGitStreaming(args, repoPath);
}

export interface GitCaptureResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export async function runGitCapture(args: string[], repoPath: string): Promise<GitCaptureResult> {
  if (!await fs.pathExists(repoPath)) {
    throw new CliError('Cursor rules repository not found at ' + repoPath, {
      code: 'GIT_ERROR',
      exitCode: ExitCode.GIT_ERROR,
    });
  }
  const env = getGitEnv();
  const res = await execa('git', args, {
    cwd: repoPath,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
    reject: false,
  });
  return {
    exitCode: typeof res.exitCode === 'number' ? res.exitCode : 1,
    stdout: res.stdout ?? '',
    stderr: res.stderr ?? '',
  };
}
