import { getLogger } from '../../logger.js';
import { pluginRegistry } from '../../plugins/index.js';
import { isJsonMode } from '../../runtime.js';
import chalk from 'chalk';
import type { SyncAdapter } from '../../adapters/types.js';
import { getConfig } from '../../config.js';
import { isEffectiveModeCompatible, isValidLinkMode } from '../../dotany/index.js';
import type { LinkMode, ManifestEntry, RepoResolverFn } from '../../dotany/types.js';
import {
  createEmptyInstallReport,
  findOrCreateRepo,
  mergeInstallReports,
  readOnlyRepoResolver,
  type InstallReport,
} from './types.js';

/**
 * Preview installing entries for a single adapter without mutating filesystem or cloning repos.
 */
export async function previewInstallEntriesForAdapter(
    adapter: SyncAdapter,
    projectPath: string,
    options: { quiet?: boolean; linkMode?: LinkMode } = {}
): Promise<InstallReport> {
    const report = createEmptyInstallReport(true);
    const globalConfig = await getConfig();
    const repos = globalConfig.repos || {};
    const manager = adapter.forProject(projectPath, readOnlyRepoResolver(repos), false, false, undefined, true);
    const status = await manager.status();

    if (status.entries.length === 0) {
        if (!options.quiet) {
            console.log(chalk.yellow(`No ${adapter.tool} ${adapter.subtype} found in ai-rules-sync*.json.`));
        }
        return report;
    }

    const [diff, manifestEntries] = await Promise.all([
        manager.diff().catch(() => null),
        manager.readManifest().catch((): Record<string, ManifestEntry> => ({})),
    ]);
    const staleAliases = new Set(diff?.toUpdate ?? []);

    for (const entry of status.entries) {
        const manifestEntry = manifestEntries[entry.alias];
        const entryLinkMode = isValidLinkMode(manifestEntry?.meta?.linkMode) ? manifestEntry.meta.linkMode : undefined;
        const requestedMode = options.linkMode ?? entryLinkMode ?? manager.linkMode;
        const modeCompatible = isEffectiveModeCompatible(requestedMode, entry.effectiveMode);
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
        } else if (entry.status === 'linked' && !staleAliases.has(entry.alias) && modeCompatible) {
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
        const part = await previewInstallEntriesForAdapter(adapter, projectPath, { quiet: options.quiet, linkMode: options.linkMode });
        if (options.report) mergeInstallReports(options.report, part);
        return part.actions.length > 0;
    }

    const globalConfig = await getConfig();
    const repos = globalConfig.repos || {};

    const repoResolver: RepoResolverFn = (repoUrl: string, entryName: string) =>
        findOrCreateRepo(repos, repoUrl, entryName);

    const manager = adapter.forProject(projectPath, repoResolver, false, false, options.linkMode);
    const result = await manager.apply({ linkMode: options.linkMode });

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
    const errorByAlias = new Map((result.errors ?? []).map(e => [e.alias, e.error]));
    for (const alias of result.skipped) {
        const reason = errorByAlias.get(alias) ?? 'skipped during apply';
        part.skipped.push({
            tool: adapter.tool,
            subtype: adapter.subtype,
            alias,
            reason,
        });
        part.errors.push({
            tool: adapter.tool,
            subtype: adapter.subtype,
            alias,
            error: reason,
        });
        part.actions.push({
            op: 'error',
            tool: adapter.tool,
            subtype: adapter.subtype,
            entry: alias,
            status: 'error',
            reason,
        });
    }

    if (options.report) {
        mergeInstallReports(options.report, part);
    }

    if (part.errors.length > 0 || part.conflicts.length > 0) {
        const details = [
            ...(part.conflicts.length > 0 ? [`${part.conflicts.length} conflict(s)`] : []),
            ...(part.errors.length > 0 ? [`${part.errors.length} error(s)`] : []),
        ].join(', ');
        console.log(chalk.yellow(`${adapter.tool} ${adapter.subtype}: ${part.linked} linked, ${details}.`));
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
    const hookBase = {
        command: 'install' as const,
        cwd: projectPath,
        userMode: false,
        dryRun: Boolean(options.dryRun),
        jsonMode: isJsonMode(),
        args: { adapterCount: adapters.length, linkMode: options.linkMode },
        logger: getLogger(),
    };
    await pluginRegistry.runBeforeHook('beforeInstall', { ...hookBase, phase: 'before' });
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
    await pluginRegistry.runAfterHook('afterInstall', { ...hookBase, phase: 'after', results: report });
    return report;
}

