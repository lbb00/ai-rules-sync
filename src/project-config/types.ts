import type { LinkMode } from '../dotany/types.js';

export const CONFIG_FILENAME = 'ai-rules-sync.json';
export const LOCAL_CONFIG_FILENAME = 'ai-rules-sync.local.json';

/** Wildcard key for fallback config when tool-specific config is not found */
export const WILDCARD_TOOL = '*';
export const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function hasOwn(obj: Record<string, unknown>, key: string): boolean {
    return !UNSAFE_KEYS.has(key) && Object.prototype.hasOwnProperty.call(obj, key);
}


/**
 * Source dir value: string (legacy) or discriminated union with mode.
 */
export type SourceDirValue = string | SourceDirFileValue | SourceDirDirectoryValue;

export interface SourceDirFileValue {
    mode: 'file';
    dir: string;
    sourceFile?: string;
    targetFile?: string;
}

export interface SourceDirDirectoryValue {
    mode: 'directory';
    dir: string;
    sourceDir?: string;
    targetName?: string;
}


/**
 * Extended rule entry with optional targetDir
 */
export type RuleEntry = string | {
    url: string;
    rule?: string;
    targetDir?: string;  // Entry-level custom target directory
    linkMode?: LinkMode; // Per-entry link strategy override (default: auto)
};

/**
 * Source directory configuration (for rules repositories).
 * Defines where source files/dirs are located in a rules repo.
 * Value can be string (dir path) or object with dir + optional overrides:
 * - File mode: sourceFile, targetFile (e.g. common/AGENTS.md -> CLAUDE.md)
 * - Directory mode: sourceDir, targetName (e.g. common/shared-rules -> cursor-rules)
 */
export interface SourceDirConfig {
    [tool: string]: Record<string, SourceDirValue> | undefined;
}

export type PluginEntry =
    | string
    | {
        resolve: string;
        options?: Record<string, unknown>;
        enabled?: boolean;
    };

export type RuleMap = Record<string, RuleEntry>;
export type SubtypeMap = Record<string, RuleMap>;
export type ToolSections = Record<string, SubtypeMap>;

/**
 * Unified configuration for ai-rules-sync.json.
 * Used both in rules repos (sourceDir) and in projects (dependency records).
 * Dynamic index signature supports any registered tool without code changes.
 */
export interface ProjectConfig {
    version?: number;
    requiresAis?: string;
    // Global path prefix for source directories (only used in rules repos)
    rootPath?: string;
    // Source directory configuration (only used in rules repos)
    sourceDir?: SourceDirConfig;
    // Optional ESM plugins (loaded per config layer with security trust boundaries)
    plugins?: PluginEntry[];
    // Dependency records — indexed by tool name, then subtype
    [tool: string]: number | string | SourceDirConfig | PluginEntry[] | SubtypeMap | undefined;
}

/**
 * Repository source configuration.
 * Uses dynamic index signature so new tools require zero changes here.
 */
export interface RepoSourceConfig {
    rootPath?: string;
    [tool: string]: string | Record<string, SourceDirValue> | undefined;
}

export type ConfigSource = 'new' | 'none';


export type ConfigPath = readonly string[];

export type SourceDirOrigin = 'override' | 'explicit' | 'wildcard' | 'default';
