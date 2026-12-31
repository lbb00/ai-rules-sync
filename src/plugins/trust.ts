import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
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
  return path.resolve(projectPath);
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
  const existing = store.trusted.find(
    e => e.specifier === specifier && (e.projectPath ?? undefined) === normProject
  );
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
    if (e.specifier !== specifier) return true;
    if (normProject && e.projectPath && e.projectPath !== normProject) return true;
    return false;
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
  const normProject = path.resolve(projectPath);
  for (const entry of store.trusted) {
    const projectMatches = !entry.projectPath || entry.projectPath === normProject;
    if (!projectMatches) continue;
    if (entry.specifier === specifier) return true;
    if (resolvedPath && entry.specifier === resolvedPath) return true;
    if (resolvedPath && (entry.specifier.startsWith('.') || path.isAbsolute(entry.specifier))) {
      const entryResolved = path.resolve(entry.projectPath ?? normProject, entry.specifier);
      if (entryResolved === resolvedPath) return true;
    }
  }
  return false;
}
