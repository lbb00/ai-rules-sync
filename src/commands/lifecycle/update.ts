import { getLogger } from '../../logger.js';
import { pluginRegistry } from '../../plugins/index.js';
import { isJsonMode } from '../../runtime.js';
import path from 'path';
import { adapterRegistry } from '../../adapters/index.js';
import { getConfig, getReposBaseDir } from '../../config.js';
import { cloneOrUpdateRepo } from '../../git.js';
import { getCombinedProjectConfig } from '../../project-config.js';
import { installAllUserEntries, installEntriesForAdapter } from '../install.js';
import {
  checkRepositories,
  ensureRepoByUrl,
  findRepoByUrl,
  getConfigSection,
  safeRunGit,
} from './check.js';
import type { CheckOptions, RepoCheckEntry, UpdateEntry, UpdateResult } from './types.js';

async function reinstallScopeEntries(scope: 'project' | 'user', projectPath: string): Promise<void> {
  if (scope === 'user') {
    await installAllUserEntries(adapterRegistry.all());
    return;
  }

  const config = await getCombinedProjectConfig(projectPath);
  for (const adapter of adapterRegistry.all()) {
    const section = getConfigSection(config, adapter.configPath);
    if (Object.keys(section).length === 0) {
      continue;
    }
    await installEntriesForAdapter(adapter, projectPath);
  }
}


function shortHead(repoPath: string): Promise<string | undefined> {
  return safeRunGit(repoPath, ['rev-parse', '--short', 'HEAD']);
}

function shouldConsiderUpdate(checkEntry?: RepoCheckEntry): boolean {
  if (!checkEntry) return true;
  return checkEntry.status === 'update-available' || checkEntry.status === 'diverged' || checkEntry.status === 'missing-local' || checkEntry.status === 'not-configured';
}

export async function updateRepositories(options: CheckOptions & { dryRun?: boolean }): Promise<UpdateResult> {
  const dryRun = options.dryRun === true;
  const hookBase = {
    command: 'update' as const,
    cwd: options.projectPath,
    userMode: Boolean(options.user),
    dryRun,
    jsonMode: isJsonMode(),
    args: { target: options.target },
    logger: getLogger(),
  };
  await pluginRegistry.runBeforeHook('beforeUpdate', { ...hookBase, phase: 'before' });
  const checked = await checkRepositories({ ...options, fetch: true });
  const config = await getConfig();
  const repos = config.repos || {};
  const checkByUrl = new Map<string, RepoCheckEntry>(checked.entries.map(entry => [entry.repoUrl, entry]));

  const entries: UpdateEntry[] = [];
  let updated = 0;
  let unchanged = 0;
  let failed = 0;

  for (const entry of checked.entries) {
    const checkEntry = checkByUrl.get(entry.repoUrl);
    if (checkEntry?.status === 'error') {
      failed++;
      entries.push({
        repoUrl: entry.repoUrl,
        repoName: entry.repoName || '(unknown)',
        localPath: entry.localPath || '',
        action: 'error',
        message: entry.message || 'Failed to inspect repository state.'
      });
      continue;
    }

    const isCandidate = shouldConsiderUpdate(checkEntry);
    if (!isCandidate) {
      entries.push({
        repoUrl: entry.repoUrl,
        repoName: entry.repoName || '(unknown)',
        localPath: entry.localPath || '',
        action: 'unchanged',
        beforeCommit: entry.currentCommit
      });
      unchanged++;
      continue;
    }

    const existingRepo = findRepoByUrl(repos, entry.repoUrl);
    if (!existingRepo && dryRun) {
      entries.push({
        repoUrl: entry.repoUrl,
        repoName: '(new)',
        localPath: path.join(getReposBaseDir(), path.basename(entry.repoUrl, '.git') || 'repo'),
        action: 'would-clone',
        message: 'Repository would be configured and cloned.'
      });
      continue;
    }

    try {
      const repo = existingRepo || await ensureRepoByUrl(repos, entry.repoUrl);
      const beforeCommit = await shortHead(repo.path);

      if (dryRun) {
        entries.push({
          repoUrl: repo.url,
          repoName: repo.name,
          localPath: repo.path,
          action: 'would-update',
          beforeCommit
        });
        continue;
      }

      await cloneOrUpdateRepo(repo);
      const afterCommit = await shortHead(repo.path);

      if (!beforeCommit || beforeCommit !== afterCommit) {
        updated++;
        entries.push({
          repoUrl: repo.url,
          repoName: repo.name,
          localPath: repo.path,
          action: 'updated',
          beforeCommit,
          afterCommit
        });
      } else {
        unchanged++;
        entries.push({
          repoUrl: repo.url,
          repoName: repo.name,
          localPath: repo.path,
          action: 'unchanged',
          beforeCommit,
          afterCommit
        });
      }
    } catch (error: any) {
      failed++;
      entries.push({
        repoUrl: entry.repoUrl,
        repoName: existingRepo?.name || '(unknown)',
        localPath: existingRepo?.path || '',
        action: 'error',
        message: error.message
      });
    }
  }

  let reinstalled = false;
  if (!dryRun && failed === 0 && checked.total > 0) {
    await reinstallScopeEntries(checked.scope, options.projectPath);
    reinstalled = true;
  }

  const updateResult: UpdateResult = {
    scope: checked.scope,
    dryRun,
    total: checked.total,
    updated,
    unchanged,
    failed,
    reinstalled,
    entries
  };
  await pluginRegistry.runAfterHook('afterUpdate', { ...hookBase, phase: 'after', results: updateResult });
  return updateResult;
}

