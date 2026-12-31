/**
 * Project & user-scope install orchestration barrel.
 * Implementation is split into cohesive modules under src/commands/install/.
 */

export {
  createEmptyInstallReport,
  type InstallConflict,
  type InstallReport,
  type InstallSkipped,
} from './install/types.js';
export {
  installEntriesForAdapter,
  installEntriesForTool,
  previewInstallEntriesForAdapter,
} from './install/project.js';
export {
  installAllUserEntries,
  installUserEntriesForAdapter,
} from './install/user.js';
