import { adapterRegistry } from '../adapters/index.js';
import type { SyncAdapter } from '../adapters/types.js';
import {
  executeAfterHooks,
  executeBeforeHooks,
  type AfterHookName,
  type BeforeHookName,
  type RegisteredPluginHooks,
} from './hooks.js';
import type { AisPlugin, HookContext, PluginStatusRecord } from './types.js';

export class PluginRegistry {
  private loadedPlugins: Map<string, AisPlugin> = new Map();
  private hookEntries: RegisteredPluginHooks[] = [];
  private statusRecords: PluginStatusRecord[] = [];
  private registeredAdapterBackups: Map<string, SyncAdapter | undefined> = new Map();

  hasPlugin(name: string): boolean {
    return this.loadedPlugins.has(name);
  }

  registerLoadedPlugin(plugin: AisPlugin, status: PluginStatusRecord): void {
    this.loadedPlugins.set(plugin.name, plugin);
    if (plugin.hooks && Object.keys(plugin.hooks).length > 0) {
      this.hookEntries.push({ pluginName: plugin.name, hooks: plugin.hooks });
    }
    this.statusRecords.push(status);
  }

  recordStatus(status: PluginStatusRecord): void {
    this.statusRecords.push(status);
  }

  registerAdapterFromPlugin(adapter: SyncAdapter): void {
    if (!this.registeredAdapterBackups.has(adapter.name)) {
      this.registeredAdapterBackups.set(adapter.name, adapterRegistry.getByName(adapter.name));
    }
    adapterRegistry.register(adapter);
  }

  listStatuses(): PluginStatusRecord[] {
    return [...this.statusRecords].sort((a, b) => {
      const nameA = a.name ?? a.specifier;
      const nameB = b.name ?? b.specifier;
      return nameA.localeCompare(nameB) || a.specifier.localeCompare(b.specifier);
    });
  }

  listLoadedPlugins(): AisPlugin[] {
    return Array.from(this.loadedPlugins.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  async runBeforeHook(hookName: BeforeHookName, ctx: HookContext): Promise<void> {
    if (this.hookEntries.length === 0) return;
    await executeBeforeHooks(this.hookEntries, hookName, ctx);
  }

  async runAfterHook(hookName: AfterHookName, ctx: HookContext): Promise<void> {
    if (this.hookEntries.length === 0) return;
    await executeAfterHooks(this.hookEntries, hookName, ctx);
  }

  rollbackPluginAdapters(adapterNames: readonly string[]): void {
    for (const adapterName of adapterNames) {
      if (!this.registeredAdapterBackups.has(adapterName)) continue;
      const previous = this.registeredAdapterBackups.get(adapterName);
      if (previous) {
        adapterRegistry.register(previous);
      } else {
        adapterRegistry.unregister(adapterName);
      }
      this.registeredAdapterBackups.delete(adapterName);
    }
  }

  reset(): void {
    for (const [adapterName, previous] of this.registeredAdapterBackups.entries()) {
      if (previous) {
        adapterRegistry.register(previous);
      } else {
        adapterRegistry.unregister(adapterName);
      }
    }
    this.registeredAdapterBackups.clear();
    this.loadedPlugins.clear();
    this.hookEntries = [];
    this.statusRecords = [];
  }
}

export const pluginRegistry = new PluginRegistry();
