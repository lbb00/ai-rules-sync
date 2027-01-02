/**
 * Project & repository configuration public API barrel.
 * Implementation is split into cohesive modules under src/project-config/.
 */

export { CURRENT_CONFIG_VERSION } from './config-schema.js';

export {
    WILDCARD_TOOL,
    type ConfigPath,
    type ConfigSource,
    type ProjectConfig,
    type RepoSourceConfig,
    type RuleEntry,
    type RuleMap,
    type SourceDirConfig,
    type SourceDirDirectoryValue,
    type SourceDirFileValue,
    type SourceDirOrigin,
    type SourceDirValue,
    type SubtypeMap,
    type ToolSections,
} from './project-config/types.js';

export {
    deleteAtPath,
    ensureAtPath,
    getAtPath,
    getConfigSectionWithFallback,
    getRuleSection,
    isSourceNameConfigured,
} from './project-config/paths.js';

export {
    mergeCombined,
    mergeLayeredConfigs,
    normalizeConfig,
} from './project-config/merge.js';

export {
    getEntryConfig,
    getSourceDir,
    getSourceDirOverride,
    getSourceFileOverride,
    getTargetDir,
    getTargetFileOverride,
    getTargetNameOverride,
    resolveSourceDir,
} from './project-config/resolve.js';

export {
    addDependencyGeneric,
    addUserDependency,
    getCombinedProjectConfig,
    getConfigSource,
    getRepoSourceConfig,
    removeDependencyGeneric,
    removeUserDependency,
} from './project-config/io.js';
