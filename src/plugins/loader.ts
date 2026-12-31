import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'fs-extra';
import { getUserConfigPath } from '../config.js';
import { ExitCode, PluginError } from '../errors.js';
import { getLogger, type Logger } from '../logger.js';
import { CONFIG_FILENAME, LOCAL_CONFIG_FILENAME, type PluginEntry } from '../project-config/types.js';
import { buildPluginAdapter } from './adapter-factory.js';
import { extractHookNames } from './hooks.js';
import { pluginRegistry, type PluginRegistry } from './registry.js';
import { isPluginTrusted } from './trust.js';
import type {
  AisPlugin,
  PluginAdapterDefinition,
  PluginFactory,
  PluginSourceKind,
  PluginStatusRecord,
} from './types.js';

export interface LoadPluginsOptions {
  cwd: string;
  allowPlugins?: boolean;
  noPlugins?: boolean;
  quietUntrustedWarning?: boolean;
  logger?: Logger;
  registry?: PluginRegistry;
}

interface NormalizedPluginEntry {
  specifier: string;
  options: Record<string, unknown>;
  enabled: boolean;
}

interface DiscoveredPluginEntry extends NormalizedPluginEntry {
  source: PluginSourceKind;
  sourceFile: string;
}

function normalizePluginEntry(entry: PluginEntry, sourceFile: string): NormalizedPluginEntry {
  if (typeof entry === 'string') {
    if (!entry.trim()) {
      throw new PluginError(`Empty plugin specifier in ${sourceFile}.`, {
        code: 'PLUGIN_ERROR',
        exitCode: ExitCode.INVALID_USAGE,
      });
    }
    return { specifier: entry.trim(), options: {}, enabled: true };
  }
  if (!entry || typeof entry !== 'object' || typeof entry.resolve !== 'string' || !entry.resolve.trim()) {
    throw new PluginError(`Invalid plugin entry in ${sourceFile}: expected string or { resolve: string }.`, {
      code: 'PLUGIN_ERROR',
      exitCode: ExitCode.INVALID_USAGE,
    });
  }
  return {
    specifier: entry.resolve.trim(),
    options: entry.options && typeof entry.options === 'object' ? entry.options : {},
    enabled: entry.enabled !== false,
  };
}

async function readPluginsFromConfigFile(
  filePath: string,
  source: PluginSourceKind
): Promise<DiscoveredPluginEntry[]> {
  if (!(await fs.pathExists(filePath))) {
    return [];
  }
  let raw: unknown;
  try {
    raw = await fs.readJson(filePath);
  } catch {
    return [];
  }
  if (!raw || typeof raw !== 'object') return [];
  const list = (raw as Record<string, unknown>).plugins;
  if (list === undefined) return [];
  if (!Array.isArray(list)) {
    throw new PluginError(`"plugins" field in ${filePath} must be an array.`, {
      code: 'PLUGIN_ERROR',
      exitCode: ExitCode.INVALID_USAGE,
    });
  }
  return list.map(entry => ({
    ...normalizePluginEntry(entry as PluginEntry, filePath),
    source,
    sourceFile: filePath,
  }));
}

function canonicalizeIfExists(p: string): string {
  const resolved = path.resolve(p);
  try {
    return fs.realpathSync.native(resolved);
  } catch {
    return resolved;
  }
}

function resolvePluginSpecifier(specifier: string, sourceFile: string): { importUrl: string; resolvedPath?: string } {
  if (specifier.startsWith('file://')) {
    try {
      const filePath = canonicalizeIfExists(fileURLToPath(specifier));
      return { importUrl: pathToFileURL(filePath).href, resolvedPath: filePath };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      throw new PluginError(`Invalid file:// plugin specifier "${specifier}": ${msg}`, {
        code: 'PLUGIN_ERROR',
        exitCode: ExitCode.INVALID_USAGE,
        cause: error,
      });
    }
  }
  if (specifier.startsWith('.') || path.isAbsolute(specifier)) {
    const absPath = canonicalizeIfExists(path.resolve(path.dirname(sourceFile), specifier));
    return { importUrl: pathToFileURL(absPath).href, resolvedPath: absPath };
  }
  try {
    const req = createRequire(sourceFile);
    const resolved = req.resolve(specifier);
    return { importUrl: pathToFileURL(resolved).href, resolvedPath: resolved };
  } catch {
    // Fall back to Node ESM specifier resolution (e.g. exports-only ESM package)
    return { importUrl: specifier };
  }
}

async function resolvePluginExport(
  mod: Record<string, unknown>,
  options: Record<string, unknown>,
  specifier: string
): Promise<AisPlugin> {
  const exported = mod.default ?? mod.plugin;
  let pluginObj: unknown;
  if (typeof exported === 'function') {
    try {
      pluginObj = await (exported as PluginFactory)(options);
    } catch (error) {
      if (error instanceof PluginError) throw error;
      const msg = error instanceof Error ? error.message : String(error);
      throw new PluginError(`Plugin "${specifier}" factory failed: ${msg}`, {
        code: 'PLUGIN_ERROR',
        exitCode: ExitCode.GENERAL_ERROR,
        hint: 'Check plugin options or run with --no-plugins to bypass plugins.',
        cause: error,
      });
    }
  } else {
    pluginObj = exported;
  }

  if (!pluginObj || typeof pluginObj !== 'object') {
    throw new PluginError(
      `Plugin "${specifier}" must export a default AisPlugin object or factory function.`,
      { code: 'PLUGIN_ERROR', exitCode: ExitCode.INVALID_USAGE }
    );
  }

  const candidate = pluginObj as Partial<AisPlugin>;
  if (typeof candidate.name !== 'string' || candidate.name.trim() === '') {
    throw new PluginError(
      `Plugin "${specifier}" is missing a valid non-empty "name" property.`,
      { code: 'PLUGIN_ERROR', exitCode: ExitCode.INVALID_USAGE }
    );
  }

  return candidate as AisPlugin;
}

export async function loadPlugins(options: LoadPluginsOptions): Promise<PluginStatusRecord[]> {
  const registry = options.registry ?? pluginRegistry;
  const logger = getLogger(options.logger);
  registry.reset();

  if (options.noPlugins) {
    return [];
  }

  const cwd = path.resolve(options.cwd);
  const userConfigPath = await getUserConfigPath();
  const projectConfigPath = path.join(cwd, CONFIG_FILENAME);
  const localConfigPath = path.join(cwd, LOCAL_CONFIG_FILENAME);

  const discovered: DiscoveredPluginEntry[] = [
    ...(await readPluginsFromConfigFile(userConfigPath, 'user')),
    ...(await readPluginsFromConfigFile(projectConfigPath, 'project')),
    ...(await readPluginsFromConfigFile(localConfigPath, 'local')),
  ];

  const envAllow = process.env.AIS_ALLOW_PLUGINS === '1';

  for (const item of discovered) {
    if (!item.enabled) {
      registry.recordStatus({
        specifier: item.specifier,
        source: item.source,
        sourceFile: item.sourceFile,
        status: 'disabled',
        reason: 'Disabled in config (enabled: false)',
        adapters: [],
        hooks: [],
      });
      continue;
    }

    const { importUrl, resolvedPath } = resolvePluginSpecifier(item.specifier, item.sourceFile);

    // Security trust boundary: project ai-rules-sync.json plugins require explicit trust
    if (item.source === 'project') {
      const trusted =
        Boolean(options.allowPlugins) ||
        envAllow ||
        (await isPluginTrusted(item.specifier, cwd, resolvedPath));

      if (!trusted) {
        if (!options.quietUntrustedWarning) {
          logger.warn(
            `[ais] Skipping untrusted project plugin "${item.specifier}" from ${CONFIG_FILENAME}. ` +
              `Pass --allow-plugins, set AIS_ALLOW_PLUGINS=1, or run: ais plugin trust "${item.specifier}"`
          );
        }
        registry.recordStatus({
          specifier: item.specifier,
          resolvedPath,
          source: item.source,
          sourceFile: item.sourceFile,
          status: 'skipped-untrusted',
          reason: 'Untrusted project plugin (pass --allow-plugins, set AIS_ALLOW_PLUGINS=1, or run ais plugin trust)',
          adapters: [],
          hooks: [],
        });
        continue;
      }
    }

    let mod: Record<string, unknown>;
    try {
      mod = (await import(importUrl)) as Record<string, unknown>;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      throw new PluginError(`Failed to load plugin "${item.specifier}": ${msg}`, {
        code: 'PLUGIN_ERROR',
        exitCode: ExitCode.GENERAL_ERROR,
        hint: `Verify the plugin path/package in ${item.sourceFile} or pass --no-plugins.`,
        cause: error,
      });
    }

    const plugin = await resolvePluginExport(mod, item.options, item.specifier);

    if (registry.hasPlugin(plugin.name)) {
      throw new PluginError(`Duplicate plugin name "${plugin.name}" (from "${item.specifier}").`, {
        code: 'PLUGIN_ERROR',
        exitCode: ExitCode.INVALID_USAGE,
      });
    }

    const registeredAdapters: string[] = [];
    const registerOneAdapter = (def: PluginAdapterDefinition): void => {
      const adapter = buildPluginAdapter(def, plugin.name);
      registry.registerAdapterFromPlugin(adapter);
      registeredAdapters.push(adapter.name);
    };

    try {
      if (Array.isArray(plugin.adapters)) {
        for (const def of plugin.adapters) {
          registerOneAdapter(def);
        }
      }

      if (typeof plugin.setup === 'function') {
        await plugin.setup({
          cwd,
          options: item.options,
          logger,
          registerAdapter: registerOneAdapter,
        });
      }
    } catch (error) {
      registry.rollbackPluginAdapters(registeredAdapters);
      if (error instanceof PluginError) throw error;
      const msg = error instanceof Error ? error.message : String(error);
      throw new PluginError(`Plugin "${plugin.name}" setup() failed: ${msg}`, {
        code: 'PLUGIN_ERROR',
        exitCode: ExitCode.GENERAL_ERROR,
        cause: error,
      });
    }

    const hooks = extractHookNames(plugin.hooks);
    registry.registerLoadedPlugin(plugin, {
      specifier: item.specifier,
      resolvedPath,
      source: item.source,
      sourceFile: item.sourceFile,
      status: 'loaded',
      name: plugin.name,
      version: plugin.version,
      adapters: registeredAdapters.sort((a, b) => a.localeCompare(b)),
      hooks,
    });
  }

  return registry.listStatuses();
}
