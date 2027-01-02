import type { SyncAdapter } from '../../adapters/types.js';
import type { ActionPlanItem } from '../../action-plan.js';
import type { LinkMode } from '../../dotany/types.js';

/**
 * Represents a discovered entry in the repository
 */
export interface DiscoveredEntry {
    adapter: SyncAdapter;
    sourceName: string;      // With suffix if file
    entryName: string;       // Without suffix (for config)
    sourcePath: string;      // Full path in repo
    isDirectory: boolean;
    suffix?: string;
    alreadyInConfig: boolean;
}

/**
 * Options for add-all command
 */
export interface AddAllOptions {
    target?: string;
    tools?: string[];
    adapters?: string[];
    dryRun?: boolean;
    force?: boolean;
    interactive?: boolean;
    isLocal?: boolean;
    skipExisting?: boolean;
    quiet?: boolean;
    sourceDirOverrides?: import('../../project-config.js').SourceDirConfig;
    linkMode?: LinkMode;
}

/**
 * Result of add-all operation
 */
export interface AddAllResult {
    installed: number;
    skipped: number;
    conflicts: Array<{ entry: string; targetPath: string; error: string }>;
    errors: Array<{ entry: string; error: string }>;
    actions: ActionPlanItem[];
}

