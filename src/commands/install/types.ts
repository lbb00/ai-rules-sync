import path from 'path';
import fs from 'fs-extra';
import chalk from 'chalk';
import { getReposBaseDir, RepoConfig, setConfig } from '../../config.js';
import { cloneOrUpdateRepo } from '../../git.js';
import type { ActionPlanItem } from '../../action-plan.js';
import type { RepoResolverFn } from '../../dotany/types.js';
import { isLocalPath, resolveLocalPath } from '../../utils.js';

export interface InstallConflict {
    tool: string;
    subtype: string;
    alias: string;
    targetPath: string;
    error: string;
}

export interface InstallSkipped {
    tool: string;
    subtype: string;
    alias: string;
    reason: string;
}

export interface InstallError {
    tool: string;
    subtype: string;
    alias: string;
    error: string;
}

export interface InstallReport {
    dryRun: boolean;
    linked: number;
    noop: number;
    conflicts: InstallConflict[];
    skipped: InstallSkipped[];
    errors: InstallError[];
    actions: ActionPlanItem[];
}

export function createEmptyInstallReport(dryRun = false): InstallReport {
    return {
        dryRun,
        linked: 0,
        noop: 0,
        conflicts: [],
        skipped: [],
        errors: [],
        actions: [],
    };
}

export function mergeInstallReports(target: InstallReport, part: InstallReport): void {
    target.linked += part.linked;
    target.noop += part.noop;
    target.conflicts.push(...part.conflicts);
    target.skipped.push(...part.skipped);
    target.errors.push(...part.errors);
    target.actions.push(...part.actions);
}

/**
 * Find or create a repo configuration
 */
export async function findOrCreateRepo(
    repos: Record<string, RepoConfig>,
    repoUrl: string,
    entryName: string
): Promise<RepoConfig> {
    // Check if repo already exists (by url or by path for local repos)
    for (const k in repos) {
        if (repos[k].url === repoUrl) {
            const repo = repos[k];
            if (!await fs.pathExists(repo.path)) {
                await cloneOrUpdateRepo(repo);
            }
            return repo;
        }
        if (path.resolve(repos[k].path) === path.resolve(repoUrl)) {
            return repos[k];
        }
    }

    // Local path: use directly if it exists
    if (isLocalPath(repoUrl)) {
        const resolvedPath = await resolveLocalPath(repoUrl, process.cwd());
        if (resolvedPath) {
            let name = path.basename(resolvedPath) || `repo-${Date.now()}`;
            if (repos[name]) name = `${name}-${Date.now()}`;
            const repoConfig: RepoConfig = { name, url: resolvedPath, path: resolvedPath };
            await setConfig({ repos: { ...repos, [name]: repoConfig } });
            repos[name] = repoConfig;
            return repoConfig;
        }
        throw new Error(
            `Local repository path "${repoUrl}" does not exist. ` +
            `Run "ais use <path>" first if this is a shared project.`
        );
    }

    // Create new repo config (remote URL)
    console.log(chalk.yellow(`Repository for ${entryName} not found locally. Configuring...`));

    let name = path.basename(repoUrl, '.git');
    if (!name) name = `repo-${Date.now()}`;
    if (repos[name]) name = `${name}-${Date.now()}`;

    const repoDir = path.join(getReposBaseDir(), name);
    const repoConfig: RepoConfig = { name, url: repoUrl, path: repoDir };

    await setConfig({ repos: { ...repos, [name]: repoConfig } });
    repos[name] = repoConfig;
    await cloneOrUpdateRepo(repoConfig);

    return repoConfig;
}

export function readOnlyRepoResolver(repos: Record<string, RepoConfig>): RepoResolverFn {
    return async (repoUrl: string, entryName: string) => {
        for (const repo of Object.values(repos)) {
            if (repo.url === repoUrl || path.resolve(repo.path) === path.resolve(repoUrl)) {
                return repo;
            }
        }
        if (isLocalPath(repoUrl)) {
            const resolvedPath = await resolveLocalPath(repoUrl, process.cwd());
            if (resolvedPath) {
                return {
                    name: path.basename(resolvedPath) || 'local',
                    url: resolvedPath,
                    path: resolvedPath,
                };
            }
        }
        throw new Error(`Repository for "${entryName}" (${repoUrl}) is not configured locally.`);
    };
}

