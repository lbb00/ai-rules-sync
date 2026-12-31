/**
 * Registry-driven `ais <subtype>` broadcast command groups public barrel.
 * Implementation is split into cohesive modules under src/cli/broadcast/.
 */

export { resolveScopeAdapters } from './broadcast/scope.js';
export {
  buildAddPreviewRow,
  selectStrictFailures,
  type AddPreviewRow,
} from './broadcast/preview.js';
export { registerBroadcastGroups } from './broadcast/register.js';
