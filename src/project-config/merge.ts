import { CURRENT_CONFIG_VERSION } from '../config-schema.js';
import {
    isPlainObject,
    UNSAFE_KEYS,
    type ProjectConfig,
} from './types.js';

export function normalizeConfig(raw: Record<string, unknown>): ProjectConfig {
    const config = { ...raw } as Record<string, unknown>;

    // Add version if missing
    if (!config.version) {
        config.version = CURRENT_CONFIG_VERSION;
    }

    // Normalize flat agentsMd to nested form
    if (config.agentsMd && typeof config.agentsMd === 'object') {
        const agentsMd = config.agentsMd as Record<string, unknown>;
        // Check if it's flat (has string/object values directly, not subtypes with nested records)
        const isFlat = Object.values(agentsMd).some(
            v => typeof v === 'string' || (v && typeof v === 'object' && 'url' in (v as Record<string, unknown>))
        );
        if (isFlat) {
            config.agentsMd = { file: agentsMd };
        }
    }

    // Normalize sourceDir SourceDirValue objects
    if (config.sourceDir && typeof config.sourceDir === 'object') {
        const sourceDir = config.sourceDir as Record<string, Record<string, unknown>>;
        for (const [_tool, subtypes] of Object.entries(sourceDir)) {
            if (!subtypes || typeof subtypes !== 'object') continue;
            for (const [subtype, value] of Object.entries(subtypes)) {
                if (value && typeof value === 'object' && !('mode' in (value as Record<string, unknown>))) {
                    const v = value as Record<string, unknown>;
                    if (v.sourceFile || v.targetFile) {
                        (subtypes as Record<string, unknown>)[subtype] = { mode: 'file', ...v };
                    } else if (v.sourceDir || v.targetName) {
                        (subtypes as Record<string, unknown>)[subtype] = { mode: 'directory', ...v };
                    }
                    // If only `dir` exists, keep as-is (legacy simple path object treated as string equivalent)
                }
            }
        }
    }

    return config as unknown as ProjectConfig;
}

/**
 * Merge two ProjectConfig objects dynamically.
 * Registry-driven: works with any tool/subtype combination present in the configs
 * without requiring a hardcoded tool list.
 */
export function mergeCombined(main: ProjectConfig, local: ProjectConfig): ProjectConfig {
    const result: Record<string, unknown> = {};
    const mainObj = isPlainObject(main) ? main as Record<string, unknown> : {};
    const localObj = isPlainObject(local) ? local as Record<string, unknown> : {};

    // Collect all top-level keys from both configs (skipping unsafe prototype keys)
    const allKeys = new Set([...Object.keys(mainObj), ...Object.keys(localObj)]);

    for (const key of allKeys) {
        if (UNSAFE_KEYS.has(key)) continue;
        if (key === 'version' || key === 'requiresAis' || key === 'rootPath' || key === 'sourceDir' || key === 'plugins') {
            result[key] = mainObj[key] ?? localObj[key];
        } else {
            // Tool section with subtypes: merge each subtype independently
            const mainTool = isPlainObject(mainObj[key]) ? mainObj[key] as Record<string, unknown> : {};
            const localTool = isPlainObject(localObj[key]) ? localObj[key] as Record<string, unknown> : {};
            const subtypes = new Set([...Object.keys(mainTool), ...Object.keys(localTool)]);
            const mergedTool: Record<string, unknown> = {};
            for (const subtype of subtypes) {
                if (UNSAFE_KEYS.has(subtype)) continue;
                const mainSub = isPlainObject(mainTool[subtype]) ? mainTool[subtype] as Record<string, unknown> : {};
                const localSub = isPlainObject(localTool[subtype]) ? localTool[subtype] as Record<string, unknown> : {};
                const mergedSub: Record<string, unknown> = {};
                for (const [k, v] of Object.entries(mainSub)) {
                    if (!UNSAFE_KEYS.has(k)) mergedSub[k] = v;
                }
                for (const [k, v] of Object.entries(localSub)) {
                    if (!UNSAFE_KEYS.has(k)) mergedSub[k] = v;
                }
                mergedTool[subtype] = mergedSub;
            }
            result[key] = mergedTool;
        }
    }

    return result as unknown as ProjectConfig;
}

/**
 * Merge 3 config layers in precedence order: local (private) > project (shared) > user (global).
 */
export function mergeLayeredConfigs(
    user: ProjectConfig,
    project: ProjectConfig,
    local: ProjectConfig
): ProjectConfig {
    return mergeCombined(mergeCombined(user, project), local);
}
