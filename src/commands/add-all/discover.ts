import path from 'path';
import fs from 'fs-extra';
import chalk from 'chalk';
import type { AdapterRegistry, SyncAdapter } from '../../adapters/types.js';
import { cliNameForTool, resolveToolByCliName } from '../../adapters/cli-groups.js';
import type { RepoConfig } from '../../config.js';
import {
  getCombinedProjectConfig,
  getConfigSectionWithFallback,
  getRepoSourceConfig,
  getSourceDir,
  isSourceNameConfigured,
  type ProjectConfig,
} from '../../project-config.js';
import type { DiscoveredEntry } from './types.js';

/**
 * Discover entries for a single adapter
 */
export async function discoverEntriesForAdapter(
    adapter: SyncAdapter,
    repo: RepoConfig,
    projectPath: string,
    sourceDirOverrides?: import('../../project-config.js').SourceDirConfig
): Promise<DiscoveredEntry[]> {
    const repoDir = repo.path;
    const entries: DiscoveredEntry[] = [];

    // Merge overrides: CLI > global config
    let effectiveOverride: import('../../project-config.js').SourceDirConfig | undefined;
    if (sourceDirOverrides) {
        effectiveOverride = sourceDirOverrides;
    } else if (repo.sourceDir) {
        effectiveOverride = repo.sourceDir;
    }

    // Get source directory from repo config
    const repoConfig = await getRepoSourceConfig(repoDir);
    const sourceDir = getSourceDir(repoConfig, adapter.tool, adapter.subtype, adapter.defaultSourceDir, effectiveOverride);
    const sourceDirPath = path.join(repoDir, sourceDir);

    // Check if source directory exists
    if (!await fs.pathExists(sourceDirPath)) {
        return entries;
    }

    // Read project config to check what's already configured
    let projectConfig;
    try {
        projectConfig = await getCombinedProjectConfig(projectPath);
    } catch (_e) {
        projectConfig = {};
    }

    const [configTopLevel, configSubLevel] = adapter.configPath;
    const configSection = getConfigSectionWithFallback(projectConfig as ProjectConfig, configTopLevel, configSubLevel);

    // Read directory contents
    let items: string[];
    try {
        items = await fs.readdir(sourceDirPath);
    } catch (_e: any) {
        // Permission error or other read issue
        return entries;
    }

    // Filter out hidden files/directories
    items = items.filter(item => !item.startsWith('.'));

    for (const item of items) {
        const itemPath = path.join(sourceDirPath, item);
        let stats;

        try {
            stats = await fs.lstat(itemPath);
        } catch (_e) {
            // Can't stat this item, skip it
            continue;
        }

        // Skip broken symlinks
        if (stats.isSymbolicLink()) {
            try {
                await fs.stat(itemPath); // Follow the symlink
            } catch (_e) {
                // Broken symlink, skip
                continue;
            }
        }

        const isDirectory = stats.isDirectory();

        // Apply adapter mode filters
        if (adapter.mode === 'file') {
            // File mode: only include files matching suffixes
            if (isDirectory) continue;

            const suffixes = adapter.fileSuffixes || [];
            let matched = false;
            let matchedSuffix: string | undefined;

            for (const suffix of suffixes) {
                if (item.endsWith(suffix)) {
                    matched = true;
                    matchedSuffix = suffix;
                    break;
                }
            }

            if (!matched) continue;

            // Strip suffix to get entry name
            const entryName = matchedSuffix ? item.slice(0, -matchedSuffix.length) : item;
            const alreadyInConfig = isSourceNameConfigured(configSection, entryName);

            entries.push({
                adapter,
                sourceName: item,
                entryName,
                sourcePath: itemPath,
                isDirectory: false,
                suffix: matchedSuffix,
                alreadyInConfig
            });
        } else if (adapter.mode === 'directory') {
            // Directory mode: only include directories
            if (!isDirectory) continue;

            const alreadyInConfig = isSourceNameConfigured(configSection, item);

            entries.push({
                adapter,
                sourceName: item,
                entryName: item,
                sourcePath: itemPath,
                isDirectory: true,
                alreadyInConfig
            });
        } else if (adapter.mode === 'hybrid') {
            // Hybrid mode: include both files and directories
            const hybridSuffixes = adapter.hybridFileSuffixes || [];

            if (isDirectory) {
                // Directory
                const alreadyInConfig = isSourceNameConfigured(configSection, item);

                entries.push({
                    adapter,
                    sourceName: item,
                    entryName: item,
                    sourcePath: itemPath,
                    isDirectory: true,
                    alreadyInConfig
                });
            } else {
                // File: must match hybrid suffixes
                let matched = false;
                let matchedSuffix: string | undefined;

                for (const suffix of hybridSuffixes) {
                    if (item.endsWith(suffix)) {
                        matched = true;
                        matchedSuffix = suffix;
                        break;
                    }
                }

                if (!matched) continue;

                // Strip suffix to get entry name
                const entryName = matchedSuffix ? item.slice(0, -matchedSuffix.length) : item;
                const alreadyInConfig = isSourceNameConfigured(configSection, entryName);

                entries.push({
                    adapter,
                    sourceName: item,
                    entryName,
                    sourcePath: itemPath,
                    isDirectory: false,
                    suffix: matchedSuffix,
                    alreadyInConfig
                });
            }
        }
    }

    return entries;
}

/**
 * Discover all entries across adapters
 */
export async function discoverAllEntries(
    projectPath: string,
    repo: RepoConfig,
    adapterRegistry: AdapterRegistry,
    options?: { tools?: string[], adapters?: string[], sourceDirOverrides?: import('../../project-config.js').SourceDirConfig }
): Promise<DiscoveredEntry[]> {
    const allEntries: DiscoveredEntry[] = [];

    // Determine which adapters to use
    let adapters: SyncAdapter[];

    if (options?.adapters && options.adapters.length > 0) {
        // Filter by specific adapter names
        adapters = [];
        for (const name of options.adapters) {
            const found = adapterRegistry.getByName(name);
            if (!found) {
                console.warn(chalk.yellow(`Warning: no adapter found named "${name}".`));
                continue;
            }
            adapters.push(found);
        }
    } else if (options?.tools && options.tools.length > 0) {
        // Filter by tools (resolving CLI-group aliases like "agy" -> "antigravity-cli").
        // Unknown names are a hard error, aligned with broadcast groups'
        // resolveScopeAdapters — --tools is a primary entry point here too, so
        // silently skipping a typo'd name is worse than failing loudly.
        adapters = [];
        for (const rawTool of options.tools) {
            const tool = resolveToolByCliName(rawTool);
            if (!tool) {
                const supported = Array.from(new Set(adapterRegistry.all().map(a => cliNameForTool(a.tool)))).sort();
                throw new Error(`Unknown tool "${rawTool}" for --tools.\nSupported tools: ${supported.join(', ')}`);
            }
            adapters.push(...adapterRegistry.getForTool(tool));
        }
    } else {
        // All adapters
        adapters = adapterRegistry.all();
    }

    // Discover entries for each adapter
    for (const adapter of adapters) {
        const entries = await discoverEntriesForAdapter(adapter, repo, projectPath, options?.sourceDirOverrides);
        allEntries.push(...entries);
    }

    return allEntries;
}

