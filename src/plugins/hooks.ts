import { CliError, ExitCode, PluginError } from '../errors.js';
import type { AisLifecycleHooks, BeforeHookResult, HookContext, LifecycleHookName } from './types.js';

export interface RegisteredPluginHooks {
  pluginName: string;
  hooks: Partial<AisLifecycleHooks>;
}

export type BeforeHookName =
  | 'beforeAdd'
  | 'beforeRemove'
  | 'beforeInstall'
  | 'beforeUpdate'
  | 'beforeImport';

export type AfterHookName =
  | 'afterAdd'
  | 'afterRemove'
  | 'afterInstall'
  | 'afterUpdate'
  | 'afterImport';

export function extractHookNames(hooks?: Partial<AisLifecycleHooks>): LifecycleHookName[] {
  if (!hooks || typeof hooks !== 'object') return [];
  const names: LifecycleHookName[] = [];
  for (const [key, value] of Object.entries(hooks)) {
    if (typeof value === 'function') {
      names.push(key as LifecycleHookName);
    }
  }
  return names.sort((a, b) => a.localeCompare(b));
}

export async function executeBeforeHooks(
  entries: readonly RegisteredPluginHooks[],
  hookName: BeforeHookName,
  ctx: HookContext
): Promise<void> {
  for (const entry of entries) {
    const fn = entry.hooks[hookName];
    if (typeof fn !== 'function') continue;

    let result: BeforeHookResult;
    try {
      result = await fn(ctx);
    } catch (error) {
      if (error instanceof CliError) throw error;
      const msg = error instanceof Error ? error.message : String(error);
      throw new PluginError(`Plugin "${entry.pluginName}" hook ${hookName} failed: ${msg}`, {
        code: 'PLUGIN_ERROR',
        exitCode: ExitCode.GENERAL_ERROR,
        hint: `Check plugin "${entry.pluginName}" or run with --no-plugins to bypass plugins.`,
        cause: error,
      });
    }

    if (result && typeof result === 'object' && result.cancel === true) {
      const reason = result.reason?.trim() || `Cancelled by plugin "${entry.pluginName}" in ${hookName}.`;
      throw new PluginError(reason, {
        code: 'PLUGIN_ABORTED',
        exitCode: ExitCode.CONFLICT,
        hint: `Operation was cancelled by plugin "${entry.pluginName}" (${hookName}). Pass --no-plugins to bypass plugins.`,
      });
    }
  }
}

export async function executeAfterHooks(
  entries: readonly RegisteredPluginHooks[],
  hookName: AfterHookName,
  ctx: HookContext
): Promise<void> {
  for (const entry of entries) {
    const fn = entry.hooks[hookName];
    if (typeof fn !== 'function') continue;

    try {
      await fn(ctx);
    } catch (error) {
      if (error instanceof CliError) throw error;
      const msg = error instanceof Error ? error.message : String(error);
      throw new PluginError(`Plugin "${entry.pluginName}" hook ${hookName} failed: ${msg}`, {
        code: 'PLUGIN_ERROR',
        exitCode: ExitCode.GENERAL_ERROR,
        hint: `Check plugin "${entry.pluginName}" or run with --no-plugins to bypass plugins.`,
        cause: error,
      });
    }
  }
}
