import path from 'path';
import fs from 'fs-extra';
import { execa } from 'execa';
import { adapterRegistry } from '../../adapters/index.js';
import { getConfig, getReposBaseDir, getUserProjectConfig, RepoConfig, setConfig } from '../../config.js';
import { getGitEnv } from '../../runtime.js';
import { getCombinedProjectConfig, getRuleSection, ProjectConfig, RuleEntry } from '../../project-config.js';
import type { CheckOptions, CheckResult, CheckStatus, RepoCheckEntry } from './types.js';

function isUrlLike(target: string): boolean {
  return target.includes('://') || target.includes('git@') || target.endsWith('.git');
}

export function getConfigSection(config: ProjectConfig, configPath: string[]): Record<string, RuleEntry> {
  return getRuleSection(config, configPath);
}

function collectRepoUrls(config: ProjectConfig): string[] {
  const repoUrls = new Set<string>();

  for (const adapter of adapterRegistry.all()) {
    const section = getConfigSection(config, adapter.configPath);
    for (const value of Object.values(section)) {
      if (typeof value === 'string') {
        repoUrls.add(value);
        continue;
      }
      if (value && typeof value === 'object' && typeof value.url === 'string') {
        repoUrls.add(value.url);
      }
    }
  }

  return Array.from(repoUrls);
}

function filterRepoUrls(repoUrls: string[], repos: Record<string, RepoConfig>, target?: string): string[] {
  if (!target) return repoUrls;

  const matchByName = repos[target];
  if (matchByName) {
    return repoUrls.filter(url => url === matchByName.url);
  }

  if (isUrlLike(target)) {
    return repoUrls.filter(url => url === target);
  }

  throw new Error(`Repository "${target}" not found in configuration.`);
}

export function findRepoByUrl(repos: Record<string, RepoConfig>, repoUrl: string): RepoConfig | undefined {
  for (const repo of Object.values(repos)) {
    if (repo.url === repoUrl) {
      return repo;
    }
  }
  return undefined;
}

export async function ensureRepoByUrl(repos: Record<string, RepoConfig>, repoUrl: string): Promise<RepoConfig> {
  const existing = findRepoByUrl(repos, repoUrl);
  if (existing) return existing;

  let name = path.basename(repoUrl, '.git');
  if (!name) {
    name = `repo-${Date.now()}`;
  }

  if (repos[name] && repos[name].url !== repoUrl) {
    name = `${name}-${Date.now()}`;
  }

  const repoConfig: RepoConfig = {
    name,
    url: repoUrl,
    path: path.join(getReposBaseDir(), name)
  };

  const newRepos = { ...repos, [name]: repoConfig };
  await setConfig({ repos: newRepos });
  repos[name] = repoConfig;
  return repoConfig;
}

async function runGit(repoPath: string, args: string[]): Promise<string> {
  const result = await execa('git', args, { cwd: repoPath, env: getGitEnv() });
  return result.stdout.trim();
}

export async function safeRunGit(repoPath: string, args: string[]): Promise<string | undefined> {
  try {
    return await runGit(repoPath, args);
  } catch {
    return undefined;
  }
}

async function inspectRepo(repoUrl: string, repo: RepoConfig, shouldFetch: boolean): Promise<RepoCheckEntry> {
  const gitPath = path.join(repo.path, '.git');
  const hasRepoDir = await fs.pathExists(repo.path);
  const hasGitDir = hasRepoDir && await fs.pathExists(gitPath);

  if (!hasRepoDir || !hasGitDir) {
    return {
      repoUrl,
      repoName: repo.name,
      localPath: repo.path,
      status: 'missing-local',
      ahead: 0,
      behind: 0,
      message: 'Repository is not cloned locally.'
    };
  }

  if (shouldFetch) {
    try {
      await runGit(repo.path, ['fetch', '--quiet']);
      const remoteHead = await runGit(repo.path, ['ls-remote', '--symref', repoUrl, 'HEAD']);
      if (!/^ref:\s+refs\/heads\//m.test(remoteHead)) {
        return {
          repoUrl,
          repoName: repo.name,
          localPath: repo.path,
          status: 'no-default-branch',
          ahead: 0,
          behind: 0,
          message: 'Remote has no default branch; a fresh clone cannot restore this source.'
        };
      }
    } catch (error: any) {
      return {
        repoUrl,
        repoName: repo.name,
        localPath: repo.path,
        status: 'error',
        ahead: 0,
        behind: 0,
        message: `remote verification failed: ${error.message}`
      };
    }
  }

  const currentCommit = await safeRunGit(repo.path, ['rev-parse', '--short', 'HEAD']);
  const upstreamRef = await safeRunGit(repo.path, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}']);

  if (!upstreamRef) {
    return {
      repoUrl,
      repoName: repo.name,
      localPath: repo.path,
      status: 'no-upstream',
      ahead: 0,
      behind: 0,
      currentCommit,
      message: 'No upstream branch configured.'
    };
  }

  const counts = await safeRunGit(repo.path, ['rev-list', '--left-right', '--count', 'HEAD...@{u}']);
  if (!counts) {
    return {
      repoUrl,
      repoName: repo.name,
      localPath: repo.path,
      status: 'error',
      ahead: 0,
      behind: 0,
      currentCommit,
      upstreamRef,
      message: 'Failed to compare local and upstream commits.'
    };
  }

  const [aheadRaw, behindRaw] = counts.split(/\s+/);
  const ahead = Number.parseInt(aheadRaw || '0', 10);
  const behind = Number.parseInt(behindRaw || '0', 10);

  let status: CheckStatus = 'up-to-date';
  if (ahead > 0 && behind > 0) {
    status = 'diverged';
  } else if (behind > 0) {
    status = 'update-available';
  } else if (ahead > 0) {
    status = 'ahead';
  }

  return {
    repoUrl,
    repoName: repo.name,
    localPath: repo.path,
    status,
    ahead,
    behind,
    currentCommit,
    upstreamRef
  };
}

export async function getScopeRepoUrls(options: CheckOptions): Promise<{ scope: 'project' | 'user'; repoUrls: string[]; repos: Record<string, RepoConfig> }> {
  const scope = options.user ? 'user' : 'project';
  const projectConfig = options.user
    ? await getUserProjectConfig()
    : await getCombinedProjectConfig(options.projectPath);
  const config = await getConfig();
  const repos = config.repos || {};

  const repoUrls = filterRepoUrls(collectRepoUrls(projectConfig), repos, options.target);
  return { scope, repoUrls, repos };
}


export async function checkRepositories(options: CheckOptions): Promise<CheckResult> {
  const { scope, repoUrls, repos } = await getScopeRepoUrls(options);
  const entries: RepoCheckEntry[] = [];
  const shouldFetch = options.fetch !== false;

  for (const repoUrl of repoUrls) {
    const repo = findRepoByUrl(repos, repoUrl);
    if (!repo) {
      entries.push({
        repoUrl,
        status: 'not-configured',
        ahead: 0,
        behind: 0,
        message: 'Repository URL exists in config but is not configured locally.'
      });
      continue;
    }

    const inspected = await inspectRepo(repoUrl, repo, shouldFetch);
    entries.push(inspected);
  }

  const updateAvailable = entries.filter(entry => entry.status === 'update-available' || entry.status === 'diverged').length;
  return {
    scope,
    total: entries.length,
    updateAvailable,
    entries
  };
}

