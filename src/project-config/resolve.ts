import path from 'path';
import {
    hasOwn,
    isPlainObject,
    WILDCARD_TOOL,
    type ProjectConfig,
    type RepoSourceConfig,
    type RuleEntry,
    type SourceDirConfig,
    type SourceDirOrigin,
} from './types.js';
import {
    readNestedSourceDirValue,
    readNestedSourceDirValueFromTool,
    readNestedStringValue,
} from './paths.js';

/**
 * Resolve the source directory for a specific tool type from repo config, along with which
 * priority tier produced it.
 * @param repoConfig - The repo source configuration
 * @param tool - Tool name: 'cursor', 'copilot', 'claude', etc.
 * @param subtype - Subtype: 'rules', 'plans', 'instructions', 'skills', 'agents', etc.
 * @param defaultDir - Default directory if not configured
 * @param globalOverride - Optional override from CLI or global config (highest priority)
 */
export function resolveSourceDir(
    repoConfig: RepoSourceConfig,
    tool: string,
    subtype: string,
    defaultDir: string,
    globalOverride?: SourceDirConfig
): { dir: string; origin: SourceDirOrigin } {
    const rootPath = repoConfig.rootPath || '';

    // 1. Check globalOverride first (CLI or global config - highest priority)
    if (globalOverride) {
        const overrideDir = readNestedStringValue(globalOverride, tool, subtype);
        if (overrideDir !== undefined) {
            // globalOverride paths are relative to repo root, so no rootPath prefix
            return { dir: overrideDir, origin: 'override' };
        }
    }

    // 2. Check repoConfig for an explicit tool-specific entry
    const explicitValue = readNestedSourceDirValueFromTool(repoConfig as Record<string, unknown>, tool, subtype);
    if (explicitValue !== undefined) {
        const toolDir = typeof explicitValue === 'string' ? explicitValue : explicitValue.dir;
        return { dir: rootPath ? path.join(rootPath, toolDir) : toolDir, origin: 'explicit' };
    }

    // 3. Fall back to repoConfig's "*" wildcard entry
    if (tool !== WILDCARD_TOOL) {
        const wildcardValue = readNestedSourceDirValueFromTool(repoConfig as Record<string, unknown>, WILDCARD_TOOL, subtype);
        if (wildcardValue !== undefined) {
            const toolDir = typeof wildcardValue === 'string' ? wildcardValue : wildcardValue.dir;
            return { dir: rootPath ? path.join(rootPath, toolDir) : toolDir, origin: 'wildcard' };
        }
    }

    // 4. Nothing configured - use adapter default
    return { dir: rootPath ? path.join(rootPath, defaultDir) : defaultDir, origin: 'default' };
}

/**
 * Get the source directory for a specific tool type from repo config.
 * Thin wrapper over resolveSourceDir for call sites that only need the path.
 * @param repoConfig - The repo source configuration
 * @param tool - Tool name: 'cursor', 'copilot', 'claude', etc.
 * @param subtype - Subtype: 'rules', 'plans', 'instructions', 'skills', 'agents', etc.
 * @param defaultDir - Default directory if not configured
 * @param globalOverride - Optional override from CLI or global config (highest priority)
 */
export function getSourceDir(
    repoConfig: RepoSourceConfig,
    tool: string,
    subtype: string,
    defaultDir: string,
    globalOverride?: SourceDirConfig
): string {
    return resolveSourceDir(repoConfig, tool, subtype, defaultDir, globalOverride).dir;
}

/**
 * Get optional source file override for a tool/subtype.
 * When sourceDir uses object format { dir, sourceFile }, returns sourceFile.
 * Used when a different source filename is needed (e.g. common/AGENTS.md as CLAUDE.md source).
 */
export function getSourceFileOverride(repoConfig: RepoSourceConfig, tool: string, subtype: string): string | undefined {
    const rawValue = readNestedSourceDirValue(repoConfig, tool, subtype);
    if (rawValue && typeof rawValue === 'object' && rawValue.mode === 'file' && rawValue.sourceFile) {
        return rawValue.sourceFile;
    }
    return undefined;
}

/**
 * Get optional target file override for a tool/subtype.
 * When sourceDir uses object format { mode: 'file', dir, targetFile }, returns targetFile.
 * Used when symlink should have a different name (e.g. AGENTS.md -> CLAUDE.md).
 */
export function getTargetFileOverride(repoConfig: RepoSourceConfig, tool: string, subtype: string): string | undefined {
    const rawValue = readNestedSourceDirValue(repoConfig, tool, subtype);
    if (rawValue && typeof rawValue === 'object' && rawValue.mode === 'file' && rawValue.targetFile) {
        return rawValue.targetFile;
    }
    return undefined;
}

/**
 * Get optional source directory override for a tool/subtype (directory mode).
 * When sourceDir uses object format { mode: 'directory', dir, sourceDir }, returns sourceDir.
 * Used when a different source subdirectory is needed (e.g. common/shared-rules).
 */
export function getSourceDirOverride(repoConfig: RepoSourceConfig, tool: string, subtype: string): string | undefined {
    const rawValue = readNestedSourceDirValue(repoConfig, tool, subtype);
    if (rawValue && typeof rawValue === 'object' && rawValue.mode === 'directory' && rawValue.sourceDir) {
        return rawValue.sourceDir;
    }
    return undefined;
}

/**
 * Get optional target name override for a tool/subtype (directory mode).
 * When sourceDir uses object format { mode: 'directory', dir, targetName }, returns targetName.
 * Used when symlink directory should have a different name (e.g. shared-rules -> cursor-rules).
 * For file mode, use getTargetFileOverride instead.
 */
export function getTargetNameOverride(repoConfig: RepoSourceConfig, tool: string, subtype: string): string | undefined {
    const rawValue = readNestedSourceDirValue(repoConfig, tool, subtype);
    if (rawValue && typeof rawValue === 'object' && rawValue.mode === 'directory' && rawValue.targetName) {
        return rawValue.targetName;
    }
    return undefined;
}

/**
 * Get entry configuration from project config.
 * Falls back to * (wildcard) config when tool-specific config is not found.
 */
export function getEntryConfig(
    projectConfig: ProjectConfig,
    tool: string,
    subtype: string,
    key: string
): RuleEntry | undefined {
    if (!isPlainObject(projectConfig)) return undefined;
    const cfg = projectConfig as Record<string, unknown>;
    const toolConfig = hasOwn(cfg, tool) ? cfg[tool] : undefined;
    if (isPlainObject(toolConfig)) {
        const subtypeConfig = hasOwn(toolConfig, subtype) ? toolConfig[subtype] : undefined;
        if (isPlainObject(subtypeConfig) && hasOwn(subtypeConfig, key)) {
            return subtypeConfig[key] as RuleEntry;
        }
    }
    if (tool !== WILDCARD_TOOL) {
        const wildConfig = hasOwn(cfg, WILDCARD_TOOL) ? cfg[WILDCARD_TOOL] : undefined;
        if (isPlainObject(wildConfig)) {
            const subtypeConfig = hasOwn(wildConfig, subtype) ? wildConfig[subtype] : undefined;
            if (isPlainObject(subtypeConfig) && hasOwn(subtypeConfig, key)) {
                return subtypeConfig[key] as RuleEntry;
            }
        }
    }
    return undefined;
}

/**
 * Get the target directory for a specific tool type from project config.
 * Priority: entry-level targetDir > adapter default
 */
export function getTargetDir(
    projectConfig: ProjectConfig,
    tool: string,
    subtype: string,
    key: string,
    defaultDir: string
): string {
    // 1. Check entry-level targetDir (highest priority)
    const entry = getEntryConfig(projectConfig, tool, subtype, key);
    if (entry && typeof entry === 'object' && entry.targetDir) {
        return path.normalize(entry.targetDir);
    }

    // 2. Fall back to adapter default (lowest priority)
    return defaultDir;
}
