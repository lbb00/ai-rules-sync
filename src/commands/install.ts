/**
 * Generic install function that works with any adapter
 */

import path from 'path';
import os from 'os';
import chalk from 'chalk';
import fs from 'fs-extra';
import { SyncAdapter } from '../adapters/types.js';
import { ProjectConfig, getConfigSectionWithFallback } from '../project-config.js';
import { getConfig, setConfig, getReposBaseDir, getUserProjectConfig, getUserConfigPath, RepoConfig } from '../config.js';
import { cloneOrUpdateRepo } from '../git.js';
import { parseConfigEntry } from './helpers.js';
import { isLocalPath, resolveLocalPath } from '../utils.js';
import type { LinkMode, RepoResolverFn } from '../dotany/types.js';
import { ActionPlanItem } from '../action-plan.js';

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

export interface InstallReport {
    dryRun: boolean;
    linked: number;
    noop: number;
    conflicts: InstallConflict[];
    skipped: InstallSkipped[];
    actions: ActionPlanItem[];
}

export function createEmptyInstallReport(dryRun = false): InstallReport {
    return {
        dryRun,
        linked: 0,
        noop: 0,
        conflicts: [],
        skipped: [],
        actions: [],
    };
}

function mergeInstallReports(target: InstallReport, part: InstallReport): void {
    target.linked += part.linked;
    target.noop += part.noop;
    target.conflicts.push(...part.conflicts);
    target.skipped.push(...part.skipped);
    target.actions.push(...part.actions);
}

/**
 * Find or create a repo configuration
 */
async function findOrCreateRepo(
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

function readOnlyRepoResolver(repos: Record<string, RepoConfig>): RepoResolverFn {
    return async (repoUrl: string, entryName: string) => {
        for (const repo of Object.values(repos)) {
            if (repo.url === repoUrl || path.resolve(repo.path) === path.resolve(repoUrl)) {
                return repo;
            }
        }
        throw new Error(`Repository for "${entryName}" (${repoUrl}) is not configured locally.`);
    };
}

/**
 * Preview installing entries for a single adapter without mutating filesystem or cloning repos.
 */
export async function previewInstallEntriesForAdapter(
    adapter: SyncAdapter,
    projectPath: string,
    options: { quiet?: boolean } = {}
): Promise<InstallReport> {
    const report = createEmptyInstallReport(true);
    const globalConfig = await getConfig();
    const repos = globalConfig.repos || {};
    const manager = adapter.forProject(projectPath, readOnlyRepoResolver(repos));
    const status = await manager.status();

    if (status.entries.length === 0) {
        if (!options.quiet) {
            console.log(chalk.yellow(`No ${adapter.tool} ${adapter.subtype} found in ai-rules-sync*.json.`));
        }
        return report;
    }

    for (const entry of status.entries) {
        if (entry.status === 'conflict') {
            const msg = `Real file/directory exists at ${entry.targetPath} — will not overwrite`;
            report.conflicts.push({
                tool: adapter.tool,
                subtype: adapter.subtype,
                alias: entry.alias,
                targetPath: entry.targetPath,
                error: msg,
            });
            report.actions.push({
                op: 'conflict',
                tool: adapter.tool,
                subtype: adapter.subtype,
                entry: entry.alias,
                targetPath: entry.targetPath,
                status: 'conflict',
                reason: msg,
            });
            if (!options.quiet) {
                console.log(chalk.red(`[DRY RUN] conflict  ${adapter.tool}/${adapter.subtype} ${entry.alias} -> ${entry.targetPath}`));
            }
        } else if (entry.status === 'linked') {
            report.noop++;
            report.actions.push({
                op: 'link',
                tool: adapter.tool,
                subtype: adapter.subtype,
                entry: entry.alias,
                targetPath: entry.targetPath,
                status: 'noop',
                reason: 'already-linked',
            });
            if (!options.quiet) {
                console.log(chalk.gray(`[DRY RUN] noop      ${adapter.tool}/${adapter.subtype} ${entry.alias} -> ${entry.targetPath}`));
            }
        } else {
            report.linked++;
            report.actions.push({
                op: 'link',
                tool: adapter.tool,
                subtype: adapter.subtype,
                entry: entry.alias,
                targetPath: entry.targetPath,
                status: 'will-do',
            });
            if (!options.quiet) {
                console.log(chalk.green(`[DRY RUN] will-link ${adapter.tool}/${adapter.subtype} ${entry.alias} -> ${entry.targetPath}`));
            }
        }
    }

    return report;
}

/**
 * Generic install function - works with any adapter.
 * Uses manager.apply() from the dotfile API.
 */
export async function installEntriesForAdapter(
    adapter: SyncAdapter,
    projectPath: string,
    options: { quiet?: boolean; dryRun?: boolean; report?: InstallReport; linkMode?: LinkMode } = {}
): Promise<boolean> {
    if (options.dryRun) {
        const part = await previewInstallEntriesForAdapter(adapter, projectPath, { quiet: options.quiet });
        if (options.report) mergeInstallReports(options.report, part);
        return part.actions.length > 0;
    }

    const globalConfig = await getConfig();
    const repos = globalConfig.repos || {};

    const repoResolver: RepoResolverFn = (repoUrl: string, entryName: string) =>
        findOrCreateRepo(repos, repoUrl, entryName);

    const manager = adapter.forProject(projectPath, repoResolver, false, false, options.linkMode);
    const result = await manager.apply();

    if (result.linked.length === 0 && result.skipped.length === 0) {
        if (!options.quiet) {
            console.log(chalk.yellow(`No ${adapter.tool} ${adapter.subtype} found in ai-rules-sync*.json.`));
        }
        return false;
    }

    const part = createEmptyInstallReport(false);
    for (const item of result.linked) {
        if (!item.linked) {
            const msg = `Real file/directory exists at ${item.targetPath} — not overwritten`;
            part.conflicts.push({
                tool: adapter.tool,
                subtype: adapter.subtype,
                alias: item.targetName,
                targetPath: item.targetPath,
                error: msg,
            });
            part.actions.push({
                op: 'conflict',
                tool: adapter.tool,
                subtype: adapter.subtype,
                entry: item.targetName,
                targetPath: item.targetPath,
                status: 'conflict',
                reason: msg,
            });
        } else {
            part.linked++;
            part.actions.push({
                op: 'link',
                tool: adapter.tool,
                subtype: adapter.subtype,
                entry: item.targetName,
                targetPath: item.targetPath,
                status: 'done',
            });
        }
    }
    for (const alias of result.skipped) {
        part.skipped.push({
            tool: adapter.tool,
            subtype: adapter.subtype,
            alias,
            reason: 'skipped during apply',
        });
        part.actions.push({
            op: 'skip',
            tool: adapter.tool,
            subtype: adapter.subtype,
            entry: alias,
            status: 'skip',
            reason: 'skipped during apply',
        });
    }

    if (options.report) {
        mergeInstallReports(options.report, part);
    }

    if (part.conflicts.length > 0) {
        console.log(chalk.yellow(`${adapter.tool} ${adapter.subtype}: ${part.linked} linked, ${part.conflicts.length} conflict(s).`));
    } else {
        console.log(chalk.green(`All ${adapter.tool} ${adapter.subtype} installed successfully.`));
    }
    return true;
}

/**
 * Install all entries for a tool (all subtypes).
 */
export async function installEntriesForTool(
    adapters: SyncAdapter[],
    projectPath: string,
    options: { dryRun?: boolean; linkMode?: LinkMode } = {}
): Promise<InstallReport> {
    const report = createEmptyInstallReport(Boolean(options.dryRun));
    let anyEntries = false;
    for (const adapter of adapters) {
        const hadEntries = await installEntriesForAdapter(adapter, projectPath, {
            quiet: true,
            dryRun: options.dryRun,
            report,
            linkMode: options.linkMode,
        });
        anyEntries = anyEntries || hadEntries;
    }
    if (!anyEntries) {
        console.log(chalk.yellow('No entries found in ai-rules-sync*.json.'));
    }
    return report;
}

/**
 * Install entries for an adapter from user config (user.json)
 */
export async function installUserEntriesForAdapter(
    adapter: SyncAdapter,
    options: { dryRun?: boolean; report?: InstallReport; linkMode?: LinkMode } = {}
): Promise<InstallReport> {
    const report = createEmptyInstallReport(Boolean(options.dryRun));
    const userConfig = await getUserProjectConfig();
    const [topLevel, subLevel] = adapter.configPath;
    const entries = getConfigSectionWithFallback(userConfig as ProjectConfig, topLevel, subLevel);

    if (Object.keys(entries).length === 0) {
        console.log(chalk.yellow(`No user ${adapter.tool} ${adapter.subtype} found in user config.`));
        return report;
    }

    const config = await getConfig();
    const repos = config.repos || {};
    const projectPath = os.homedir();

    for (const [key, value] of Object.entries(entries)) {
        const { repoUrl, entryName, alias } = parseConfigEntry(key, value);
        const targetDir = typeof value === 'object' && value.targetDir ? value.targetDir : undefined;
        const resolvedTargetDir = targetDir || adapter.userTargetDir || adapter.targetDir;
        const expectedTargetPath = path.join(projectPath, resolvedTargetDir, key);

        if (options.dryRun) {
            const userMgr = adapter.forProject(projectPath, null, false, true);
            const classified = await userMgr.classifyTarget(expectedTargetPath);
            if (classified.kind === 'unmanaged' || classified.kind === 'managed-modified') {
                const msg = `Real file/directory exists at ${expectedTargetPath} — will not overwrite`;
                report.conflicts.push({
                    tool: adapter.tool,
                    subtype: adapter.subtype,
                    alias: key,
                    targetPath: expectedTargetPath,
                    error: msg,
                });
                report.actions.push({
                    op: 'conflict',
                    tool: adapter.tool,
                    subtype: adapter.subtype,
                    entry: key,
                    targetPath: expectedTargetPath,
                    status: 'conflict',
                    reason: msg,
                });
                console.log(chalk.red(`[DRY RUN] conflict  ${adapter.tool}/${adapter.subtype} ${key} -> ${expectedTargetPath}`));
            } else if (classified.kind === 'symlink' || classified.kind === 'hardlink' || classified.kind === 'managed-clean') {
                report.noop++;
                report.actions.push({
                    op: 'link',
                    tool: adapter.tool,
                    subtype: adapter.subtype,
                    entry: key,
                    targetPath: expectedTargetPath,
                    status: 'noop',
                    reason: 'already-linked',
                });
                console.log(chalk.gray(`[DRY RUN] noop      ${adapter.tool}/${adapter.subtype} ${key} -> ${expectedTargetPath}`));
            } else {
                report.linked++;
                report.actions.push({
                    op: 'link',
                    tool: adapter.tool,
                    subtype: adapter.subtype,
                    entry: key,
                    targetPath: expectedTargetPath,
                    status: 'will-do',
                });
                console.log(chalk.green(`[DRY RUN] will-link ${adapter.tool}/${adapter.subtype} ${key} -> ${expectedTargetPath}`));
            }
            continue;
        }

        console.log(chalk.blue(`Installing ${adapter.tool} ${adapter.subtype} "${entryName}" (as "${key}") from ${repoUrl}...`));

        const repoConfig = await findOrCreateRepo(repos, repoUrl, entryName);

        const entryLinkMode = typeof value === 'object' && value.linkMode ? value.linkMode : undefined;
        const linkResult = await adapter.link({
            projectPath,
            name: entryName,
            repo: repoConfig,
            alias,
            isLocal: false,
            targetDir,
            skipIgnore: true,
            linkMode: options.linkMode ?? entryLinkMode,
        });

        const actualTargetPath = path.join(projectPath, resolvedTargetDir, linkResult.targetName);
        if (!linkResult.linked) {
            const msg = `Real file/directory exists at ${actualTargetPath} — not overwritten`;
            report.conflicts.push({
                tool: adapter.tool,
                subtype: adapter.subtype,
                alias: key,
                targetPath: actualTargetPath,
                error: msg,
            });
            report.actions.push({
                op: 'conflict',
                tool: adapter.tool,
                subtype: adapter.subtype,
                entry: key,
                targetPath: actualTargetPath,
                status: 'conflict',
                reason: msg,
            });
        } else {
            report.linked++;
            report.actions.push({
                op: 'link',
                tool: adapter.tool,
                subtype: adapter.subtype,
                entry: key,
                targetPath: actualTargetPath,
                status: 'done',
            });
        }
    }

    if (options.report) {
        mergeInstallReports(options.report, report);
    }

    if (!options.dryRun) {
        console.log(chalk.green(`All user ${adapter.tool} ${adapter.subtype} installed successfully.`));
    }
    return report;
}

/**
 * Install all user entries for all adapters
 */
export async function installAllUserEntries(
    adapters: SyncAdapter[],
    options: { dryRun?: boolean; linkMode?: LinkMode } = {}
): Promise<{ total: number; report: InstallReport }> {
    const userConfigPath = await getUserConfigPath();
    const userConfig = await getUserProjectConfig();
    const report = createEmptyInstallReport(Boolean(options.dryRun));

    let total = 0;

    for (const adapter of adapters) {
        const [topLevel, subLevel] = adapter.configPath;
        const entries = getConfigSectionWithFallback(userConfig as ProjectConfig, topLevel, subLevel);
        if (Object.keys(entries).length > 0) {
            await installUserEntriesForAdapter(adapter, { dryRun: options.dryRun, report, linkMode: options.linkMode });
            total += Object.keys(entries).length;
        }
    }

    if (total === 0) {
        console.log(chalk.yellow(`No user config found. Use "ais claude md add <name> --user" to add entries.`));
    } else {
        const displayPath = userConfigPath.replace(os.homedir(), '~');
        console.log(chalk.gray(`\nUser config: ${displayPath}`));
        console.log(chalk.green(options.dryRun ? `[DRY RUN] Checked ${total} entries.` : `Installed ${total} entries.`));
    }

    return { total, report };
}
