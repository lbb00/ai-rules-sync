import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'fs-extra';
import type { TrustedPluginEntry, TrustedPluginsStore } from './types.js';

function getAisRootDir(env: Record<string, string | undefined> = process.env): string {
  if (env.AIS_STATE_DIR) {
    return path.resolve(env.AIS_STATE_DIR);
  }
  return path.join(os.homedir(), '.ais');
}

export function getTrustedPluginsFilePath(env: Record<string, string | undefined> = process.env): string {
  return path.join(getAisRootDir(env), 'trusted-plugins.json');
}

function canonicalPath(p: string): string {
  const resolved = path.resolve(p);
  try {
    return fs.realpathSync.native(resolved);
  } catch {
    return resolved;
  }
}

function isLocalPathLike(specifier: string): boolean {
  if (specifier.startsWith('file://')) return true;
  if (specifier.startsWith('.') || path.isAbsolute(specifier)) return true;
  // Scoped npm packages like @acme/ais-plugin are NOT local paths
  if (specifier.startsWith('@')) return false;
  if (specifier.includes('/') || specifier.includes('\\')) return true;
  return /\.[cm]?js$/i.test(specifier);
}

function resolveSpecifierToCanonicalPath(specifier: string, baseDir?: string): string | undefined {
  const normalized = specifier.replace(/\\/g, '/');
  if (normalized.startsWith('file://')) {
    try {
      return canonicalPath(fileURLToPath(normalized));
    } catch {
      return undefined;
    }
  }
  if (!isLocalPathLike(specifier)) {
    return undefined;
  }
  if (path.isAbsolute(specifier)) {
    return canonicalPath(specifier);
  }
  if (!baseDir) {
    return undefined;
  }
  return canonicalPath(path.resolve(baseDir, normalized));
}

async function readTrustedStore(filePath: string): Promise<TrustedPluginsStore> {
  if (!(await fs.pathExists(filePath))) {
    return { version: 1, trusted: [] };
  }
  try {
    const raw = await fs.readJson(filePath);
    if (raw && typeof raw === 'object' && Array.isArray(raw.trusted)) {
      return {
        version: 1,
        trusted: raw.trusted.filter(
          (e: unknown): e is TrustedPluginEntry =>
            typeof e === 'object' &&
            e !== null &&
            typeof (e as TrustedPluginEntry).specifier === 'string'
        ),
      };
    }
  } catch {
    // Treat unreadable store as empty rather than crashing
  }
  return { version: 1, trusted: [] };
}

async function writeTrustedStoreAtomic(filePath: string, store: TrustedPluginsStore): Promise<void> {
  await fs.ensureDir(path.dirname(filePath));
  const sorted: TrustedPluginsStore = {
    version: 1,
    trusted: [...store.trusted].sort((a, b) => {
      const s = a.specifier.localeCompare(b.specifier);
      if (s !== 0) return s;
      return (a.projectPath ?? '').localeCompare(b.projectPath ?? '');
    }),
  };
  const tmpPath = `${filePath}.tmp-${process.pid}-${crypto.randomBytes(6).toString('hex')}`;
  await fs.writeJson(tmpPath, sorted, { spaces: 2 });
  await fs.move(tmpPath, filePath, { overwrite: true });
}

function normalizeProjectPath(projectPath?: string): string | undefined {
  if (!projectPath) return undefined;
  return canonicalPath(projectPath);
}

function specifiersMatch(
  entrySpecifier: string,
  targetSpecifier: string,
  baseDir?: string,
  targetResolvedPath?: string
): boolean {
  if (entrySpecifier === targetSpecifier) return true;
  const targetCanon = targetResolvedPath
    ? canonicalPath(targetResolvedPath)
    : resolveSpecifierToCanonicalPath(targetSpecifier, baseDir);
  if (!targetCanon) return false;
  if (entrySpecifier === targetCanon) return true;
  const entryCanon = resolveSpecifierToCanonicalPath(entrySpecifier, baseDir);
  return Boolean(entryCanon && entryCanon === targetCanon);
}

export async function listTrustedPlugins(): Promise<TrustedPluginEntry[]> {
  const store = await readTrustedStore(getTrustedPluginsFilePath());
  return store.trusted;
}

export async function trustPlugin(
  specifier: string,
  projectPath?: string
): Promise<{ entry: TrustedPluginEntry; added: boolean; storePath: string }> {
  const storePath = getTrustedPluginsFilePath();
  const store = await readTrustedStore(storePath);
  const normProject = normalizeProjectPath(projectPath);
  const existing = store.trusted.find(e => {
    const entryProj = e.projectPath ? canonicalPath(e.projectPath) : undefined;
    if (entryProj !== normProject) return false;
    return specifiersMatch(e.specifier, specifier, normProject);
  });
  if (existing) {
    return { entry: existing, added: false, storePath };
  }
  const entry: TrustedPluginEntry = {
    specifier,
    ...(normProject ? { projectPath: normProject } : {}),
    trustedAt: new Date().toISOString(),
  };
  store.trusted.push(entry);
  await writeTrustedStoreAtomic(storePath, store);
  return { entry, added: true, storePath };
}

export async function untrustPlugin(
  specifier: string,
  projectPath?: string
): Promise<{ removed: number; storePath: string }> {
  const storePath = getTrustedPluginsFilePath();
  const store = await readTrustedStore(storePath);
  const normProject = normalizeProjectPath(projectPath);
  const before = store.trusted.length;
  store.trusted = store.trusted.filter(e => {
    const entryProj = e.projectPath ? canonicalPath(e.projectPath) : undefined;
    if (normProject) {
      // Project-scoped untrust only removes entries scoped to this project (never global entries)
      if (entryProj !== normProject) return true;
    }
    const baseDir = entryProj ?? normProject;
    return !specifiersMatch(e.specifier, specifier, baseDir);
  });
  const removed = before - store.trusted.length;
  if (removed > 0) {
    await writeTrustedStoreAtomic(storePath, store);
  }
  return { removed, storePath };
}

export async function isPluginTrusted(
  specifier: string,
  projectPath: string,
  resolvedPath?: string
): Promise<boolean> {
  const store = await readTrustedStore(getTrustedPluginsFilePath());
  const normProject = canonicalPath(projectPath);
  const normResolved = resolvedPath ? canonicalPath(resolvedPath) : undefined;
  for (const entry of store.trusted) {
    const entryProj = entry.projectPath ? canonicalPath(entry.projectPath) : undefined;
    const projectMatches = !entryProj || entryProj === normProject;
    if (!projectMatches) continue;
    if (specifiersMatch(entry.specifier, specifier, entryProj ?? normProject, normResolved)) {
      return true;
    }
  }
  return false;
}
