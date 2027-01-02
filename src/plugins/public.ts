import type { AisPlugin } from './types.js';

export type {
  AisLifecycleHooks,
  AisPlugin,
  BeforeHookResult,
  HookContext,
  LifecycleCommand,
  LifecycleHookName,
  Logger,
  PluginAdapterDefinition,
  PluginEntry,
  PluginFactory,
  PluginSetupContext,
} from './types.js';

/**
 * Type-safe helper for authoring ai-rules-sync ESM plugins.
 */
export function definePlugin(plugin: AisPlugin): AisPlugin {
  return plugin;
}
