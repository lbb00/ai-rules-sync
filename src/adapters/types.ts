import { RepoConfig } from '../config.js';
import type { DotfileManager } from '../dotany/manager.js';
import type { RepoResolverFn, LinkMode, EffectiveLinkMode } from '../dotany/types.js';
import type { Logger } from '../logger.js';

/**
 * SyncAdapter defines how a specific type of AI tool configuration
 * should be synchronized from a rules repository to a project.
 */
export interface SyncAdapter {
    /** Unique identifier for this adapter, e.g. "cursor-rules" */
    name: string;

    /** Tool name, e.g. "cursor", "copilot" */
    tool: string;

    /** Subtype under the tool, e.g. "rules", "plans", "instructions" */
    subtype: string;

    /** Config key path, e.g. ['cursor', 'rules'] or ['copilot', 'instructions'] */
    configPath: string[];

    /** Default source directory in rules repo, e.g. ".cursor/rules", ".cursor/plans", ".github/instructions" */
    defaultSourceDir: string;

    /** Target directory in project (relative to project root), e.g. ".cursor/rules" */
    targetDir: string;

    /** Optional override target directory for user-level (global) mode, relative to home dir */
    userTargetDir?: string;

    /** Sync mode: 'directory' for linking folders, 'file' for linking individual files, 'hybrid' for both */
    mode: 'directory' | 'file' | 'hybrid';

    /** For file mode: valid file suffixes to match, e.g. ['.instructions.md', '.md'] */
    fileSuffixes?: string[];

    /** For hybrid mode: file suffixes to try when source could be file or directory */
    hybridFileSuffixes?: string[];

    /**
     * Optional hook to resolve the actual source path.
     * Default behavior: join(repoDir, rootPath, name)
     * For file mode with suffixes, this handles suffix resolution.
     * @param options.sourceFileOverride - When set (from rules repo sourceDir), use this file instead of name (file mode)
     * @param options.sourceDirOverride - When set (from rules repo sourceDir), use this subdir instead of name (directory mode)
     */
    resolveSource?(
        repoDir: string,
        rootPath: string,
        name: string,
        options?: { sourceFileOverride?: string; sourceDirOverride?: string }
    ): Promise<ResolvedSource>;

    /**
     * Optional hook to resolve the target name (filename or directory name).
     * Default behavior: use alias if provided, otherwise use name.
     */
    resolveTargetName?(name: string, alias?: string, sourceSuffix?: string): string;

    /**
     * Create a DotfileManager bound to a specific project and repo.
     * Provides the full dotfile API (add, remove, apply, diff, status, import, readManifest).
     * Pass null as repo for remove-only operations (no source resolution needed).
     * isUser reads/writes user.json (via UserRulesSyncManifest) and targets
     * userTargetDir instead of targetDir, mirroring link()'s skipIgnore branch.
     */
    forProject(projectPath: string, repo: RepoConfig | RepoResolverFn | null, isLocal?: boolean, isUser?: boolean, linkMode?: LinkMode, readOnly?: boolean): DotfileManager;

    /** Add a dependency to project config */
    addDependency(
        projectPath: string,
        name: string,
        repoUrl: string,
        alias?: string,
        isLocal?: boolean,
        targetDir?: string,
        linkMode?: LinkMode
    ): Promise<void>;

    /** Remove a dependency from project config */
    removeDependency(
        projectPath: string,
        alias: string
    ): Promise<{ removedFrom: string[] }>;

    /** Link entry from repo to project (filesystem) */
    link(options: SyncOptions): Promise<LinkResult>;

    /** Unlink entry from project (filesystem). Pass isUser=true to resolve userTargetDir (global mode) instead of targetDir. */
    unlink(projectPath: string, alias: string, isUser?: boolean): Promise<void>;
}

/**
 * Result of resolving a source path
 */
export interface ResolvedSource {
    /** Resolved source name (may include suffix) */
    sourceName: string;

    /** Full path to the source file/directory */
    sourcePath: string;

    /** Detected suffix (for file mode) */
    suffix?: string;
}

/**
 * Result of a link operation
 */
export interface LinkResult {
    /** The resolved source name */
    sourceName: string;

    /** The target name in the project */
    targetName: string;

    /** Whether the link was created (false if skipped due to existing non-symlink) */
    linked: boolean;

    /** Concrete link mode used (when linked is true) */
    effectiveMode?: EffectiveLinkMode;

    /** Canonical SHA-256 content hash when materialized via copy or hardlink */
    contentHash?: string;
}

/**
 * Options for link/unlink operations
 */
export interface SyncOptions {
    /** Project root path */
    projectPath: string;

    /** Name of the rule/instruction/plan in the rules repo */
    name: string;

    /** Repository configuration */
    repo: RepoConfig;

    /** Optional alias for the target */
    alias?: string;

    /** Whether this is a local/private entry (uses .git/info/exclude instead of .gitignore) */
    isLocal?: boolean;

    /** Optional custom target directory for this entry */
    targetDir?: string;

    /** When true, skip gitignore/.git/info/exclude management (used for global mode) */
    skipIgnore?: boolean;

    /** Optional per-target link mode override (defaults to 'auto') */
    linkMode?: LinkMode;

    /** Optional injectable logger (defaults to active core logger) */
    logger?: Logger;
}

/**
 * Registry of all available adapters
 */
export interface AdapterRegistry {
    /** Get adapter by tool and subtype, e.g. ("cursor", "rules") */
    get(tool: string, subtype: string): SyncAdapter | undefined;

    /** Get adapter by name, e.g. "cursor-rules" */
    getByName(name: string): SyncAdapter | undefined;

    /** Get all adapters for a tool, e.g. all adapters for "cursor" */
    getForTool(tool: string): SyncAdapter[];

    /** Get the default adapter for a tool (first subtype) */
    getDefaultForTool(tool: string): SyncAdapter | undefined;

    /** List all registered adapters */
    all(): SyncAdapter[];

    /** Register a new adapter */
    register(adapter: SyncAdapter): void;

    /** Unregister an adapter by name */
    unregister(name: string): boolean;
}
