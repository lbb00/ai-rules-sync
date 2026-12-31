import {
    hasOwn,
    isPlainObject,
    UNSAFE_KEYS,
    WILDCARD_TOOL,
    type ConfigPath,
    type ProjectConfig,
    type RepoSourceConfig,
    type RuleEntry,
    type SourceDirDirectoryValue,
    type SourceDirFileValue,
    type SourceDirValue,
} from './types.js';

export function readNestedStringValueFromTool(source: Record<string, unknown>, tool: string, subtype: string): string | undefined {
    const toolConfig = source[tool];
    if (!toolConfig || typeof toolConfig !== 'object') {
        return undefined;
    }
    const value = (toolConfig as Record<string, unknown>)[subtype];
    return typeof value === 'string' ? value : undefined;
}

export function readNestedStringValue(source: unknown, tool: string, subtype: string): string | undefined {
    if (!source || typeof source !== 'object') {
        return undefined;
    }
    const src = source as Record<string, unknown>;
    const fromTool = readNestedStringValueFromTool(src, tool, subtype);
    if (fromTool !== undefined) return fromTool;
    if (tool !== WILDCARD_TOOL) {
        return readNestedStringValueFromTool(src, WILDCARD_TOOL, subtype);
    }
    return undefined;
}

export function readNestedSourceDirValueFromTool(source: Record<string, unknown>, tool: string, subtype: string): SourceDirValue | undefined {
    const toolConfig = source[tool];
    if (!toolConfig || typeof toolConfig !== 'object') {
        return undefined;
    }
    const value = (toolConfig as Record<string, unknown>)[subtype];
    if (typeof value === 'string') return value;
    if (value && typeof value === 'object') {
        const v = value as Record<string, unknown>;
        if (typeof v.dir === 'string') {
            // Has mode field - new format
            if (v.mode === 'file') return value as SourceDirFileValue;
            if (v.mode === 'directory') return value as SourceDirDirectoryValue;
            // Legacy format without mode - infer
            if (v.sourceFile || v.targetFile) return { mode: 'file', ...v } as SourceDirFileValue;
            if (v.sourceDir || v.targetName) return { mode: 'directory', ...v } as SourceDirDirectoryValue;
            // Just dir - treat as string equivalent
            return v.dir as string;
        }
    }
    return undefined;
}

export function readNestedSourceDirValue(source: unknown, tool: string, subtype: string): SourceDirValue | undefined {
    if (!source || typeof source !== 'object') {
        return undefined;
    }
    const src = source as Record<string, unknown>;
    const fromTool = readNestedSourceDirValueFromTool(src, tool, subtype);
    if (fromTool !== undefined) return fromTool;
    if (tool !== WILDCARD_TOOL) {
        return readNestedSourceDirValueFromTool(src, WILDCARD_TOOL, subtype);
    }
    return undefined;
}


export function writeNestedValue(target: RepoSourceConfig, tool: string, subtype: string, value: SourceDirValue): void {
    const mutable = target as Record<string, unknown>;
    const existingToolConfig = mutable[tool];
    const toolConfig =
        existingToolConfig && typeof existingToolConfig === 'object'
            ? (existingToolConfig as Record<string, unknown>)
            : {};
    toolConfig[subtype] = value;
    mutable[tool] = toolConfig;
}


/**
 * Dynamically iterate over all tool/subtype pairs present in a source object,
 * extracting entries where the value is a string (source directory paths).
 * Replaces the previous hardcoded REPO_SOURCE_PATHS constant.
 */
export function buildRepoSourceFromNestedStrings(source: unknown, rootPath?: string): { hasAny: boolean; config: RepoSourceConfig } {
    const config: RepoSourceConfig = { rootPath };
    let hasAny = false;

    if (!source || typeof source !== 'object') {
        return { hasAny, config };
    }

    const src = source as Record<string, unknown>;
    for (const [tool, toolConfig] of Object.entries(src)) {
        if (tool === 'rootPath' || tool === 'sourceDir') continue;
        if (!toolConfig || typeof toolConfig !== 'object') continue;

        for (const [subtype, value] of Object.entries(toolConfig as Record<string, unknown>)) {
            if (typeof value === 'string') {
                hasAny = true;
                writeNestedValue(config, tool, subtype, value);
            } else if (value && typeof value === 'object' && typeof (value as Record<string, unknown>).dir === 'string') {
                hasAny = true;
                const v = value as Record<string, unknown>;
                if (v.mode === 'file' || v.mode === 'directory') {
                    writeNestedValue(config, tool, subtype, value as SourceDirValue);
                } else if (v.sourceFile || v.targetFile) {
                    writeNestedValue(config, tool, subtype, { mode: 'file', ...v } as SourceDirFileValue);
                } else if (v.sourceDir || v.targetName) {
                    writeNestedValue(config, tool, subtype, { mode: 'directory', ...v } as SourceDirDirectoryValue);
                } else {
                    // Just dir - treat as string
                    writeNestedValue(config, tool, subtype, v.dir as string);
                }
            }
        }
    }

    return { hasAny, config };
}

/**
 * Get a value at a nested path in an object
 */
export function getAtPath(obj: unknown, configPath: ConfigPath): unknown {
    let current: unknown = obj;
    for (const key of configPath) {
        if (!isPlainObject(current) || !hasOwn(current, key)) return undefined;
        current = current[key];
    }
    return current;
}

/**
 * Ensure a nested path exists in an object, creating empty objects as needed
 */
export function ensureAtPath(obj: Record<string, unknown>, configPath: ConfigPath): Record<string, unknown> {
    let current: Record<string, unknown> = obj;
    for (const key of configPath) {
        if (UNSAFE_KEYS.has(key)) {
            throw new Error(`Unsafe config key "${key}" is not allowed.`);
        }
        if (!isPlainObject(current[key])) {
            current[key] = {};
        }
        current = current[key] as Record<string, unknown>;
    }
    return current;
}

/**
 * Delete a key at a nested path
 */
export function deleteAtPath(obj: unknown, configPath: ConfigPath, key: string): boolean {
    const parent = getAtPath(obj, configPath);
    if (isPlainObject(parent) && hasOwn(parent, key)) {
        delete parent[key];
        return true;
    }
    return false;
}

/**
 * Whether a given repo-side source name is already configured in a section —
 * either as a plain (non-aliased) key, or as the `rule` an aliased entry
 * points back to (`"my-alias": { url, rule: sourceName }`). A raw
 * `sourceName in section` check misses aliased entries entirely, since their
 * config key is the alias, not the source name.
 */
export function isSourceNameConfigured(section: Record<string, RuleEntry>, sourceName: string): boolean {
    if (hasOwn(section as Record<string, unknown>, sourceName)) return true;
    return Object.values(section).some(
        entry => typeof entry === 'object' && entry !== null && entry.rule === sourceName
    );
}

/**
 * Get a config section (tool.subtype) with fallback to * when tool-specific section is not found.
 * Use this when reading dependency records (rules, skills, etc.) from project config.
 */
export function getConfigSectionWithFallback(
    config: ProjectConfig,
    tool: string,
    subtype: string
): Record<string, RuleEntry> {
    return getRuleSection(config, [tool, subtype]);
}

/**
 * Get the rule section for a given config path.
 * Falls back to * (wildcard) config when tool-specific section is not found.
 */
export function getRuleSection(config: ProjectConfig, configPath: ConfigPath): Record<string, RuleEntry> {
    const section = getAtPath(config, configPath);
    if (section !== undefined && section !== null && typeof section === 'object') {
        return section as Record<string, RuleEntry>;
    }
    if (configPath.length >= 2 && configPath[0] !== WILDCARD_TOOL) {
        const wildSection = getAtPath(config, [WILDCARD_TOOL, configPath[1]]);
        if (wildSection !== undefined && wildSection !== null && typeof wildSection === 'object') {
            return wildSection as Record<string, RuleEntry>;
        }
    }
    return {};
}

/**
 * Normalize legacy config formats to current version.
 * - Adds version field if missing
 * - Converts flat agentsMd to nested agentsMd.file
 * - Adds mode field to SourceDirValue objects
 */
