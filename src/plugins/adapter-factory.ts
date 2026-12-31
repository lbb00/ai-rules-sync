import path from 'node:path';
import fs from 'fs-extra';
import {
  createBaseAdapter,
  createMultiSuffixResolver,
  createSuffixAwareTargetResolver,
} from '../adapters/base.js';
import { BROADCAST_GROUPS, RESERVED_TOP_LEVEL_WORDS } from '../adapters/cli-groups.js';
import { adapterRegistry } from '../adapters/index.js';
import type { ResolvedSource, SyncAdapter } from '../adapters/types.js';
import { ExitCode, PluginError } from '../errors.js';
import type { PluginAdapterDefinition } from './types.js';

const IDENT_RE = /^[a-z][a-z0-9-]*$/;

function validateRelativeTargetDir(dir: string, fieldName: string, pluginName: string): void {
  if (!dir || typeof dir !== 'string' || dir.trim() === '') {
    throw new PluginError(`Plugin "${pluginName}" adapter has invalid ${fieldName}: must be a non-empty string.`, {
      code: 'PLUGIN_ERROR',
      exitCode: ExitCode.INVALID_USAGE,
    });
  }
  if (path.isAbsolute(dir)) {
    throw new PluginError(`Plugin "${pluginName}" adapter ${fieldName} "${dir}" must be a relative path.`, {
      code: 'PLUGIN_ERROR',
      exitCode: ExitCode.INVALID_USAGE,
    });
  }
  const normalized = path.posix.normalize(dir.replace(/\\/g, '/'));
  if (normalized === '..' || normalized.startsWith('../')) {
    throw new PluginError(`Plugin "${pluginName}" adapter ${fieldName} "${dir}" must not escape the target root.`, {
      code: 'PLUGIN_ERROR',
      exitCode: ExitCode.INVALID_USAGE,
    });
  }
}

export function buildPluginAdapter(def: PluginAdapterDefinition, pluginName: string): SyncAdapter {
  if (!def || typeof def !== 'object') {
    throw new PluginError(`Plugin "${pluginName}" provided an invalid adapter definition.`, {
      code: 'PLUGIN_ERROR',
      exitCode: ExitCode.INVALID_USAGE,
    });
  }
  if (!IDENT_RE.test(def.tool)) {
    throw new PluginError(
      `Plugin "${pluginName}" adapter tool "${def.tool}" must be lowercase kebab-case (matching /^[a-z][a-z0-9-]*$/).`,
      { code: 'PLUGIN_ERROR', exitCode: ExitCode.INVALID_USAGE }
    );
  }
  if (!IDENT_RE.test(def.subtype)) {
    throw new PluginError(
      `Plugin "${pluginName}" adapter subtype "${def.subtype}" must be lowercase kebab-case (matching /^[a-z][a-z0-9-]*$/).`,
      { code: 'PLUGIN_ERROR', exitCode: ExitCode.INVALID_USAGE }
    );
  }
  if (RESERVED_TOP_LEVEL_WORDS.includes(def.tool) || Object.prototype.hasOwnProperty.call(BROADCAST_GROUPS, def.tool)) {
    throw new PluginError(
      `Plugin "${pluginName}" adapter tool "${def.tool}" collides with a reserved CLI command or broadcast group.`,
      { code: 'PLUGIN_ERROR', exitCode: ExitCode.INVALID_USAGE }
    );
  }
  if (def.mode !== 'directory' && def.mode !== 'file' && def.mode !== 'hybrid') {
    throw new PluginError(
      `Plugin "${pluginName}" adapter mode "${String(def.mode)}" must be "directory", "file", or "hybrid".`,
      { code: 'PLUGIN_ERROR', exitCode: ExitCode.INVALID_USAGE }
    );
  }

  validateRelativeTargetDir(def.targetDir, 'targetDir', pluginName);
  if (def.userTargetDir !== undefined) {
    validateRelativeTargetDir(def.userTargetDir, 'userTargetDir', pluginName);
  }

  const adapterName = `${def.tool}-${def.subtype}`;
  const existing = adapterRegistry.getByName(adapterName);
  if (existing && !def.override) {
    throw new PluginError(
      `Plugin "${pluginName}" cannot register adapter "${adapterName}": an adapter with this name already exists (set override: true to replace it).`,
      { code: 'PLUGIN_ERROR', exitCode: ExitCode.INVALID_USAGE }
    );
  }

  const suffixes = def.knownSuffixes && def.knownSuffixes.length > 0
    ? def.knownSuffixes
    : def.fileExtension
      ? [def.fileExtension]
      : undefined;

  let resolveSource: SyncAdapter['resolveSource'];
  let resolveTargetName: SyncAdapter['resolveTargetName'];

  if (def.fileName) {
    const fixedName = def.fileName;
    const fixedExt = path.extname(fixedName) || undefined;
    resolveSource = async (
      repoDir: string,
      rootPath: string,
      name: string,
      resolveOptions?: { sourceFileOverride?: string; sourceDirOverride?: string }
    ): Promise<ResolvedSource> => {
      const basePath = path.join(repoDir, rootPath);
      const effective = resolveOptions?.sourceFileOverride ?? name;
      const candidates = [
        effective,
        path.join(effective, fixedName),
        fixedName,
      ];
      for (const cand of candidates) {
        const full = path.join(basePath, cand);
        if (await fs.pathExists(full)) {
          const stats = await fs.stat(full);
          if (stats.isFile()) {
            return { sourceName: cand, sourcePath: full, suffix: fixedExt };
          }
        }
      }
      throw new Error(`${fixedName} not found in repository for "${name}".`);
    };
    resolveTargetName = () => fixedName;
  } else if (def.mode === 'file' && suffixes && suffixes.length > 0) {
    resolveSource = createMultiSuffixResolver(suffixes, def.subtype, { allowDirectoryMatch: false });
    resolveTargetName = createSuffixAwareTargetResolver(suffixes);
  } else if (def.mode === 'hybrid' && suffixes && suffixes.length > 0) {
    resolveSource = createMultiSuffixResolver(suffixes, def.subtype, { allowDirectoryMatch: true });
    resolveTargetName = createSuffixAwareTargetResolver(suffixes);
  }

  return createBaseAdapter({
    name: adapterName,
    tool: def.tool,
    subtype: def.subtype,
    configPath: def.configPath && def.configPath.length >= 2 ? def.configPath : [def.tool, def.subtype],
    defaultSourceDir: def.defaultSourceDir ?? def.targetDir,
    targetDir: def.targetDir,
    userTargetDir: def.userTargetDir,
    mode: def.mode,
    ...(def.mode === 'file' && suffixes ? { fileSuffixes: suffixes } : {}),
    ...(def.mode === 'hybrid' && suffixes ? { hybridFileSuffixes: suffixes } : {}),
    ...(def.linkMode ? { linkMode: def.linkMode } : {}),
    resolveSource,
    resolveTargetName,
  });
}
