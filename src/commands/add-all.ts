/**
 * Batch discovery and add-all command barrel.
 * Implementation is split into cohesive modules under src/commands/add-all/.
 */

export type {
  AddAllOptions,
  AddAllResult,
  DiscoveredEntry,
} from './add-all/types.js';
export {
  discoverAllEntries,
  discoverEntriesForAdapter,
} from './add-all/discover.js';
export {
  handleAddAll,
  installDiscoveredEntries,
} from './add-all/install.js';
