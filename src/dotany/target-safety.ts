import fs from 'fs-extra';
import path from 'path';
import type { Stats } from 'fs';
import type { ManagedLinkMeta, ManifestEntry } from './types.js';
import { computeContentHash, isEffectiveLinkMode, type ManagedLinkStateStore } from './link-strategy.js';

export async function safeRealpath(p: string): Promise<string> {
    try {
        if (typeof fs.realpath !== 'function') return p;
        const result = await fs.realpath(p);
        return typeof result === 'string' && result.length > 0 ? result : p;
    } catch {
        return p;
    }
}

export async function assertSafeTargetPath(absoluteRoot: string, targetPath: string): Promise<void> {
    if (targetPath.includes('\0')) {
        throw new Error(`Invalid target path containing null byte: "${targetPath}"`);
    }
    const resolvedRoot = path.resolve(absoluteRoot);
    const resolvedTarget = path.resolve(targetPath);
    const rel = path.relative(resolvedRoot, resolvedTarget);
    if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
        throw new Error(`Target path "${targetPath}" escapes target root "${resolvedRoot}"`);
    }
    // Resolve symlinks on the nearest existing ancestor directory to prevent
    // escaping targetRoot through a symlinked parent directory.
    const realRoot = await safeRealpath(resolvedRoot);
    let ancestor = path.dirname(resolvedTarget);
    while (ancestor !== resolvedRoot && !(await fs.pathExists(ancestor))) {
        const parent = path.dirname(ancestor);
        if (parent === ancestor) break;
        ancestor = parent;
    }
    const realAncestor = await safeRealpath(ancestor);
    const realRel = path.relative(realRoot, realAncestor);
    if (realRel === '..' || realRel.startsWith(`..${path.sep}`) || path.isAbsolute(realRel)) {
        throw new Error(`Target path "${targetPath}" escapes target root via symlinked parent directory "${realAncestor}"`);
    }
}

export type TargetClassification =
    | { kind: 'missing' }
    | { kind: 'symlink'; rawTarget: string; resolvedTarget: string }
    | { kind: 'hardlink'; meta: ManagedLinkMeta; sourcePath: string; inSync: boolean }
    | { kind: 'managed-clean'; meta: ManagedLinkMeta; currentHash: string }
    | { kind: 'managed-modified'; meta: ManagedLinkMeta; currentHash: string }
    | { kind: 'unmanaged' };

export function getStateKey(targetRoot: string, targetPath: string): string {
    const resolvedRoot = path.resolve(targetRoot);
    const resolvedTarget = path.resolve(targetPath);
    return path.relative(resolvedRoot, resolvedTarget).split(path.sep).join('/');
}

export function extractManifestManagedMeta(entry?: ManifestEntry): ManagedLinkMeta | null {
    const meta = entry?.meta;
    if (!meta || typeof meta !== 'object') return null;
    if (isEffectiveLinkMode(meta.effectiveMode) && typeof meta.sourcePath === 'string') {
        return {
            effectiveMode: meta.effectiveMode,
            sourcePath: meta.sourcePath,
            ...(typeof meta.contentHash === 'string' ? { contentHash: meta.contentHash } : {}),
            ...(typeof meta.dev === 'number' && Number.isFinite(meta.dev) ? { dev: meta.dev } : {}),
            ...(typeof meta.ino === 'number' && Number.isFinite(meta.ino) ? { ino: meta.ino } : {}),
        };
    }
    return null;
}

export async function readManagedMeta(
    stateStore: ManagedLinkStateStore,
    targetRoot: string,
    targetPath: string,
    manifestEntry?: ManifestEntry
): Promise<ManagedLinkMeta | null> {
    const fromStore = await stateStore.get(getStateKey(targetRoot, targetPath));
    if (fromStore) return fromStore;
    return extractManifestManagedMeta(manifestEntry);
}

export async function lstatIfExists(target: string): Promise<Stats | null> {
    try {
        return await fs.lstat(target);
    } catch {
        return null;
    }
}

export async function pathExistsNoFollow(target: string): Promise<boolean> {
    return (await lstatIfExists(target)) !== null;
}

export async function findWithCommonSuffix(
    targetDir: string,
    alias: string,
    knownSuffixes: readonly string[] = []
): Promise<string | undefined> {
    for (const suffix of knownSuffixes) {
        if (!alias.endsWith(suffix)) {
            const candidate = path.join(targetDir, `${alias}${suffix}`);
            if (await pathExistsNoFollow(candidate)) return candidate;
        }
    }
    return undefined;
}

export async function classifyExistingTarget(
    stateStore: ManagedLinkStateStore,
    targetRoot: string,
    targetPath: string,
    manifestEntry?: ManifestEntry
): Promise<TargetClassification> {
    const st = await lstatIfExists(targetPath);
    if (!st) return { kind: 'missing' };

    if (st.isSymbolicLink()) {
        const rawTarget = await fs.readlink(targetPath);
        const resolvedTarget = path.isAbsolute(rawTarget)
            ? path.resolve(rawTarget)
            : path.resolve(path.dirname(targetPath), rawTarget);
        return { kind: 'symlink', rawTarget, resolvedTarget };
    }

    const meta = await readManagedMeta(stateStore, targetRoot, targetPath, manifestEntry);
    if (!meta) {
        return { kind: 'unmanaged' };
    }

    if (meta.effectiveMode === 'hardlink') {
        if (!st.isFile()) {
            return { kind: 'unmanaged' };
        }
        const srcStat = await lstatIfExists(meta.sourcePath);
        if (srcStat && srcStat.isFile() && st.dev === srcStat.dev && st.ino === srcStat.ino) {
            return { kind: 'hardlink', meta, sourcePath: path.resolve(meta.sourcePath), inSync: true };
        }
        // Source may have been atomically replaced (new inode) while target still retains
        // the original managed inode recorded at materialization time.
        if (typeof meta.dev === 'number' && typeof meta.ino === 'number' && st.dev === meta.dev && st.ino === meta.ino) {
            return { kind: 'hardlink', meta, sourcePath: path.resolve(meta.sourcePath), inSync: false };
        }
        return { kind: 'unmanaged' };
    }

    if (meta.effectiveMode !== 'copy' || !meta.contentHash) {
        return { kind: 'unmanaged' };
    }

    const currentHash = await computeContentHash(targetPath);
    if (currentHash === meta.contentHash) {
        return { kind: 'managed-clean', meta, currentHash };
    }
    return { kind: 'managed-modified', meta, currentHash };
}
