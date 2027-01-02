import { getLogger } from '../../logger.js';
import { pluginRegistry } from '../../plugins/index.js';
import { isJsonMode } from '../../runtime.js';
import os from 'os';
import path from 'path';
import chalk from 'chalk';
import type { SyncAdapter } from '../../adapters/types.js';
import { getConfig, getUserConfigPath, getUserProjectConfig } from '../../config.js';
import { computeContentHash, isEffectiveModeCompatible } from '../../dotany/index.js';
import type { LinkMode } from '../../dotany/types.js';
import {
  getConfigSectionWithFallback,
  type ProjectConfig,
} from '../../project-config.js';
import { parseConfigEntry } from '../helpers.js';
import {
  createEmptyInstallReport,
  findOrCreateRepo,
  mergeInstallReports,
  type InstallReport,
} from './types.js';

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
            } else if (
                (() => {
                    const entryLinkMode = typeof value === 'object' && value.linkMode ? value.linkMode : undefined;
                    const requestedMode = options.linkMode ?? entryLinkMode ?? userMgr.linkMode;
                    if (classified.kind === 'symlink') return isEffectiveModeCompatible(requestedMode, 'symlink');
                    if (classified.kind === 'hardlink') return classified.inSync && isEffectiveModeCompatible(requestedMode, 'hardlink');
                    if (classified.kind === 'managed-clean') return isEffectiveModeCompatible(requestedMode, classified.meta.effectiveMode);
                    return false;
                })()
                && (
                    classified.kind !== 'managed-clean'
                    || (await computeContentHash(classified.meta.sourcePath).catch(() => null)) === classified.currentHash
                )
            ) {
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
    const hookBase = {
        command: 'install' as const,
        cwd: os.homedir(),
        userMode: true,
        dryRun: Boolean(options.dryRun),
        jsonMode: isJsonMode(),
        args: { adapterCount: adapters.length, linkMode: options.linkMode },
        logger: getLogger(),
    };
    await pluginRegistry.runBeforeHook('beforeInstall', { ...hookBase, phase: 'before' });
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

    const out = { total, report };
    await pluginRegistry.runAfterHook('afterInstall', { ...hookBase, phase: 'after', results: out });
    return out;
}

