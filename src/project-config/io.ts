import fs from 'fs-extra';
import path from 'path';
import type { LinkMode } from '../dotany/types.js';
import { getUserConfigPath, getUserProjectConfig, saveUserProjectConfig } from '../config.js';
import { assertSupportedConfigVersion, CURRENT_CONFIG_VERSION } from '../config-schema.js';
import {
    CONFIG_FILENAME,
    isPlainObject,
    LOCAL_CONFIG_FILENAME,
    WILDCARD_TOOL,
    type ConfigPath,
    type ConfigSource,
    type ProjectConfig,
    type RepoSourceConfig,
    type RuleEntry,
} from './types.js';
import {
    buildRepoSourceFromNestedStrings,
    deleteAtPath,
    ensureAtPath,
} from './paths.js';
import { mergeCombined, normalizeConfig } from './merge.js';

async function readConfigFile<T>(filePath: string): Promise<T> {
    if (!await fs.pathExists(filePath)) return {} as T;
    let value: Record<string, unknown>;
    try {
        value = await fs.readJson(filePath);
    } catch (error: any) {
        throw new Error(`Failed to read ${filePath}: ${error.message}`);
    }
    if (!isPlainObject(value)) {
        throw new Error(`Failed to read ${filePath}: expected a JSON object`);
    }
    assertSupportedConfigVersion(value, filePath);
    return value as T;
}

async function hasAnyNewConfig(projectPath: string): Promise<boolean> {
    return (
        await fs.pathExists(path.join(projectPath, CONFIG_FILENAME)) ||
        await fs.pathExists(path.join(projectPath, LOCAL_CONFIG_FILENAME))
    );
}


export async function getConfigSource(projectPath: string): Promise<ConfigSource> {
    if (await hasAnyNewConfig(projectPath)) return 'new';
    return 'none';
}

/**
 * Read repository-side source configuration (used when `projectPath` is a rules repo).
 * Returns the full config which may contain sourceDir.
 * Supports sourceDir-based repository configuration.
 */
export async function getRepoSourceConfig(projectPath: string): Promise<RepoSourceConfig> {
    const newPath = path.join(projectPath, CONFIG_FILENAME);
    if (await fs.pathExists(newPath)) {
        const config = await readConfigFile<ProjectConfig>(newPath);

        // New format: sourceDir is present
        if (config.sourceDir) {
            return buildRepoSourceFromNestedStrings(config.sourceDir, config.rootPath).config;
        }

        // Not a rules repo config (no sourceDir)
        return { rootPath: config.rootPath };
    }
    return {};
}

export async function getCombinedProjectConfig(projectPath: string): Promise<ProjectConfig> {
    const mainRaw = await readConfigFile<Record<string, unknown>>(path.join(projectPath, CONFIG_FILENAME));
    const localRaw = await readConfigFile<Record<string, unknown>>(path.join(projectPath, LOCAL_CONFIG_FILENAME));
    const main = normalizeConfig(mainRaw);
    const local = normalizeConfig(localRaw);
    return mergeCombined(main, local);
}

async function readNewConfigForWrite(projectPath: string, isLocal: boolean): Promise<ProjectConfig> {
    const configPath = path.join(projectPath, isLocal ? LOCAL_CONFIG_FILENAME : CONFIG_FILENAME);
    return await readConfigFile<ProjectConfig>(configPath);
}

async function writeNewConfig(projectPath: string, isLocal: boolean, config: ProjectConfig): Promise<void> {
    const configPath = path.join(projectPath, isLocal ? LOCAL_CONFIG_FILENAME : CONFIG_FILENAME);
    const output = { version: CURRENT_CONFIG_VERSION, ...config };
    await fs.writeJson(configPath, output, { spaces: 2 });
}

/**
 * Generic function to add a dependency to project config
 * This function works with any adapter by using the configPath
 */
export async function addDependencyGeneric(
    projectPath: string,
    configPath: ConfigPath,
    name: string,
    repoUrl: string,
    alias?: string,
    isLocal: boolean = false,
    targetDir?: string,
    linkMode?: LinkMode
): Promise<void> {
    const config = await readNewConfigForWrite(projectPath, isLocal);

    const section = ensureAtPath(config as Record<string, unknown>, configPath);

    const targetName = alias || name;
    const persistLinkMode = linkMode && linkMode !== 'auto' ? linkMode : undefined;

    // Build entry value
    let entryValue: RuleEntry;
    if (targetDir || (alias && alias !== name) || persistLinkMode) {
        // Use object format if targetDir, alias, or explicit linkMode is specified
        entryValue = {
            url: repoUrl,
            ...(alias && alias !== name ? { rule: name } : {}),
            ...(targetDir ? { targetDir } : {}),
            ...(persistLinkMode ? { linkMode: persistLinkMode } : {}),
        };
    } else {
        // Use simple string format
        entryValue = repoUrl;
    }

    section[targetName] = entryValue;

    await writeNewConfig(projectPath, isLocal, config);
}

/**
 * Try to delete a key from config at configPath; if not found and configPath is tool-specific,
 * try deleting from wildcard path ['*', subtype].
 */
function deleteAtPathWithFallback(config: unknown, configPath: ConfigPath, key: string): boolean {
    if (deleteAtPath(config, configPath, key)) return true;
    if (configPath.length >= 2 && configPath[0] !== WILDCARD_TOOL) {
        return deleteAtPath(config, [WILDCARD_TOOL, configPath[1]], key);
    }
    return false;
}

/**
 * Generic function to remove a dependency from project config.
 * Tries tool-specific path first, then falls back to * when entry is in wildcard config.
 */
export async function removeDependencyGeneric(
    projectPath: string,
    configPath: ConfigPath,
    alias: string
): Promise<{ removedFrom: string[] }> {
    const removedFrom: string[] = [];

    const mainPath = path.join(projectPath, CONFIG_FILENAME);
    const mainConfig = await readConfigFile<ProjectConfig>(mainPath);
    if (deleteAtPathWithFallback(mainConfig, configPath, alias)) {
        await fs.writeJson(mainPath, mainConfig, { spaces: 2 });
        removedFrom.push(CONFIG_FILENAME);
    }

    const localPath = path.join(projectPath, LOCAL_CONFIG_FILENAME);
    const localConfig = await readConfigFile<ProjectConfig>(localPath);
    if (deleteAtPathWithFallback(localConfig, configPath, alias)) {
        await fs.writeJson(localPath, localConfig, { spaces: 2 });
        removedFrom.push(LOCAL_CONFIG_FILENAME);
    }

    return { removedFrom };
}

/**
 * Add a dependency to the user project config (user.json).
 * Used when --user flag is set.
 */
export async function addUserDependency(
    configPath: ConfigPath,
    name: string,
    repoUrl: string,
    alias?: string,
    targetDir?: string,
    linkMode?: LinkMode
): Promise<void> {
    const config = await getUserProjectConfig();

    const section = ensureAtPath(config as Record<string, unknown>, configPath);

    const targetName = alias || name;
    const persistLinkMode = linkMode && linkMode !== 'auto' ? linkMode : undefined;

    let entryValue: RuleEntry;
    if (targetDir || (alias && alias !== name) || persistLinkMode) {
        entryValue = {
            url: repoUrl,
            ...(alias && alias !== name ? { rule: name } : {}),
            ...(targetDir ? { targetDir } : {}),
            ...(persistLinkMode ? { linkMode: persistLinkMode } : {}),
        };
    } else {
        entryValue = repoUrl;
    }

    section[targetName] = entryValue;
    await saveUserProjectConfig(config);
}

/**
 * Remove a dependency from the user project config (user.json).
 * Used when --user flag is set.
 * Tries tool-specific path first, then falls back to * when entry is in wildcard config.
 */
export async function removeUserDependency(
    configPath: ConfigPath,
    alias: string
): Promise<{ removedFrom: string[] }> {
    const removedFrom: string[] = [];
    const userPath = await getUserConfigPath();
    const config = await getUserProjectConfig();

    if (deleteAtPathWithFallback(config, configPath, alias)) {
        await saveUserProjectConfig(config);
        removedFrom.push(path.basename(userPath));
    }

    return { removedFrom };
}

