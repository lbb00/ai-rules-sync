/**
 * Core interfaces for the dotfile abstraction library.
 * This module provides a generic, pluggable foundation for dotfile management.
 */

/** Requested link strategy for materializing a target */
/** Minimal structural logger interface (matches src/logger.ts Logger without creating an import cycle) */
export interface DotfileLogger {
    log(message: string): void;
    info(message: string): void;
    warn(message: string): void;
    error(message: string): void;
}

export type LinkMode = 'auto' | 'symlink' | 'junction' | 'hardlink' | 'copy';

/** Concrete link strategy that actually materialized the target */
export type EffectiveLinkMode = 'symlink' | 'junction' | 'hardlink' | 'copy';

/**
 * Injectable filesystem link primitives for deterministic cross-platform testing
 * (e.g. simulating win32, EPERM/EACCES/ENOTSUP, EXDEV).
 */
export interface LinkPrimitives {
    platform?: NodeJS.Platform;
    symlink?: (source: string, target: string, isDir: boolean) => Promise<void>;
    junction?: (source: string, target: string) => Promise<void>;
    hardlink?: (source: string, target: string) => Promise<void>;
    copy?: (source: string, target: string, isDir: boolean) => Promise<void>;
}

/** Persisted metadata for non-symlink managed targets ('copy' or 'hardlink') */
export interface ManagedLinkMeta {
    effectiveMode: EffectiveLinkMode;
    /** Canonical SHA-256 hex digest of materialized content (recorded for 'copy' targets; hardlinks use inode identity) */
    contentHash?: string;
    /** Resolved absolute source path at materialization time */
    sourcePath: string;
    /** Target file device ID at materialization time (recorded for 'hardlink' targets) */
    dev?: number;
    /** Target file inode number at materialization time (recorded for 'hardlink' targets) */
    ino?: number;
}

/** Config passed to SourceResolver.resolve() */
export interface ResolveConfig {
    repoUrl?: string;
    targetDir?: string;
    [key: string]: unknown;
}

/** Pluggable source resolver interface */
export interface SourceResolver {
    resolve(name: string, config: ResolveConfig): Promise<ResolvedSource>;
    resolveFromManifest?(entry: ManifestEntry): Promise<ResolvedSource>;
    list?(config: ResolveConfig): Promise<string[]>;
    destinationPath?(name: string): Promise<string>;
}

export interface ResolvedSource {
    /** Final filename (may include suffix) */
    name: string;
    /** Absolute path to the source */
    path: string;
    /** Detected suffix, if any */
    suffix?: string;
    /** Override target filename (e.g. when sourceFile maps AGENTS.md -> CLAUDE.md) */
    targetName?: string;
}

/** Pluggable manifest persistence interface */
export interface ManifestStore {
    readAll(): Promise<Record<string, ManifestEntry>>;
    write(key: string, value: ManifestEntry): Promise<void>;
    delete(key: string): Promise<void>;
}

export interface ManifestEntry {
    sourceName: string;
    /** Plugin-specific metadata (e.g. repoUrl, targetDir, linkMode, effectiveMode, contentHash) */
    meta?: Record<string, unknown>;
}

/** Result of a link operation */
export interface LinkResult {
    sourceName: string;
    targetName: string;
    linked: boolean;
    /** Absolute path to the target; callers can use this to compute ignore entries */
    targetPath: string;
    /** Concrete link mode used to materialize this target (when linked is true) */
    effectiveMode?: EffectiveLinkMode;
    /** Canonical SHA-256 content hash when materialized via 'copy' */
    contentHash?: string;
}

/** Options for add() */
export interface AddOptions {
    alias?: string;
    targetDir?: string;
    repoUrl?: string;
    /** Per-entry link mode override (defaults to manager's linkMode or 'auto') */
    linkMode?: LinkMode;
    /** When true, allows replacing a user-modified managed copy/hardlink */
    force?: boolean;
}

/** Options for remove() and unstow() */
export interface RemoveOptions {
    /** When true, allows deleting a user-modified managed copy/hardlink */
    force?: boolean;
}

/** Outcome of remove() */
export interface DotfileRemoveResult {
    removed: boolean;
    conflict: boolean;
    targetPath: string;
}

/** Options for apply() */
export interface ApplyOptions {
    /** Explicit install-time link mode override (takes precedence over per-entry linkMode and adapter defaults) */
    linkMode?: LinkMode;
}

export interface ApplyResult {
    linked: LinkResult[];
    skipped: string[];
    errors?: Array<{ alias: string; error: string }>;
}

/** Result of a stow operation (batch link) */
export type StowResult = LinkResult[];

/** diff() returns: differences between manifest and filesystem */
export interface DiffResult {
    toCreate: string[];   // in manifest but target missing
    toUpdate: string[];   // target exists but stale, wrong source, or conflict
    toDelete: string[];   // target exists but not in manifest (orphans)
}

/** status() returns: per-entry link status */
export interface StatusEntry {
    alias: string;
    sourceName: string;
    targetPath: string;
    status: 'linked' | 'missing' | 'conflict'; // conflict = unmanaged file or user-modified managed copy
    effectiveMode?: EffectiveLinkMode;
}
export interface StatusResult { entries: StatusEntry[]; }

/** Options for import() */
export interface ManagerImportOptions {
    alias?: string;
    force?: boolean;
    repoUrl?: string;
    /** Per-entry link mode override for linking back after import */
    linkMode?: LinkMode;
}

/**
 * Dynamic repo resolver function for multi-repo support.
 * Returns Promise<any> to avoid coupling with app-specific RepoConfig type.
 */
export type RepoResolverFn = (repoUrl: string, entryName: string) => Promise<any>;

/** DotfileManager creation options */
export interface DotfileCreateOptions {
    name: string;
    source: SourceResolver;
    /** Target directory relative to targetRoot */
    targetDir: string;
    /** Defaults to process.cwd() */
    targetRoot?: string;
    mode?: 'file' | 'directory' | 'hybrid';
    /** If not provided, operates in stow mode (no manifest) */
    manifest?: ManifestStore;
    /** Optional target name resolver (handles suffix-aware renaming) */
    resolveTargetName?: (name: string, alias?: string, sourceSuffix?: string) => string;
    /**
     * Suffixes this adapter may append to a manifest alias when linking
     * (e.g. ['.mdc', '.md']). Used to locate the real on-disk file when a
     * manifest alias was stored without its suffix (the documented
     * string-shorthand config format, e.g. {"react": "url"} for an entry
     * whose linked file is actually "react.mdc").
     */
    knownSuffixes?: string[];
    /** Default link mode for this manager (defaults to 'auto', preferring 'symlink') */
    linkMode?: LinkMode;
    /** Optional per-target linkMode resolver (takes targetName and optional alias) */
    resolveLinkMode?: (targetName: string, alias?: string) => LinkMode | undefined;
    /** Optional injectable link primitives for deterministic cross-platform testing */
    linkPrimitives?: LinkPrimitives;
    /** Optional custom path for persisting non-symlink ('copy'/'hardlink') managed fingerprints */
    stateFile?: string;
    /** Optional injectable logger (defaults to active core logger) */
    logger?: DotfileLogger;
}
