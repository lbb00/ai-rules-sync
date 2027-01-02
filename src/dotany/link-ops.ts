import fs from 'fs-extra';
import path from 'path';
import { uninstall as linkanyUninstall } from 'linkany';
import type {
    EffectiveLinkMode,
    LinkMode,
    LinkPrimitives,
    ManifestEntry,
} from './types.js';
import {
    computeContentHash,
    createLinkWithFallback,
    type ManagedLinkStateStore,
} from './link-strategy.js';
import {
    classifyExistingTarget,
    getStateKey,
    lstatIfExists,
    pathExistsNoFollow,
} from './target-safety.js';

export interface RollbackHandle {
    commit(): Promise<void>;
    restore(): Promise<void>;
}

export interface DoLinkOutcome {
    outcome: 'linked' | 'noop' | 'conflict';
    effectiveMode?: EffectiveLinkMode;
    contentHash?: string;
    rollback?: RollbackHandle;
}

export interface LinkOpsContext {
    stateStore: ManagedLinkStateStore;
    targetRoot: string;
    defaultLinkMode?: LinkMode;
    linkPrimitives?: LinkPrimitives;
}

export async function unlinkSymlinkWithLinkany(target: string): Promise<boolean> {
    const { result } = await linkanyUninstall(
        {
            version: 1 as const,
            installs: [{ source: target, target }],
        },
        { audit: false }
    );

    if (!result.ok) {
        throw new Error(result.errors.join('; ') || `Failed to unlink symlink: ${target}`);
    }

    return result.changes.some(c => c.action === 'unlink');
}

/**
 * Materialize source -> target using the configured LinkMode and fallback chain.
 * Returns an exact RollbackHandle when outcome is 'linked' so callers (e.g. add/import)
 * can restore pre-operation state cleanly if a subsequent manifest write fails.
 */
export async function doLink(
    ctx: LinkOpsContext,
    source: string,
    target: string,
    options: { linkMode?: LinkMode; force?: boolean; manifestEntry?: ManifestEntry } = {}
): Promise<DoLinkOutcome> {
    const requestedMode = options.linkMode ?? ctx.defaultLinkMode ?? 'auto';
    const force = options.force ?? false;
    const stateKey = getStateKey(ctx.targetRoot, target);
    const resolvedSource = path.resolve(source);

    const classified = await classifyExistingTarget(ctx.stateStore, ctx.targetRoot, target, options.manifestEntry);
    const prevStateMeta = await ctx.stateStore.get(stateKey);

    // 1. Check conflicts and idempotent no-op cases
    if (classified.kind === 'unmanaged') {
        return { outcome: 'conflict' };
    }

    if (classified.kind === 'managed-modified' && !force) {
        return { outcome: 'conflict' };
    }

    if (classified.kind === 'symlink') {
        const wantsSymlink = requestedMode === 'auto' || requestedMode === 'symlink' || requestedMode === 'junction';
        if (wantsSymlink && classified.resolvedTarget === resolvedSource) {
            const mode: EffectiveLinkMode = requestedMode === 'junction' ? 'junction' : 'symlink';
            return { outcome: 'noop', effectiveMode: mode };
        }
    }

    if (classified.kind === 'hardlink') {
        const wantsHardlink = requestedMode === 'auto' || requestedMode === 'hardlink';
        if (classified.inSync && wantsHardlink && path.resolve(classified.sourcePath) === resolvedSource) {
            return { outcome: 'noop', effectiveMode: 'hardlink' };
        }
    }

    if (classified.kind === 'managed-clean') {
        const modeCompatible = requestedMode === 'auto' || requestedMode === classified.meta.effectiveMode;
        if (modeCompatible && path.resolve(classified.meta.sourcePath) === resolvedSource) {
            const sourceHash = await computeContentHash(source);
            if (classified.currentHash === sourceHash) {
                return {
                    outcome: 'noop',
                    effectiveMode: classified.meta.effectiveMode,
                    contentHash: classified.currentHash,
                };
            }
        }
    }

    // 2. Snapshot existing target before removing/replacing it
    let prevSymlinkRaw: string | null = null;
    let prevSymlinkWasDir = false;
    let prevBackupPath: string | null = null;

    if (classified.kind === 'symlink') {
        prevSymlinkRaw = classified.rawTarget;
        const prevTargetStat = await fs.stat(target).catch(() => null);
        prevSymlinkWasDir = Boolean(
            prevTargetStat?.isDirectory()
            || options.manifestEntry?.meta?.effectiveMode === 'junction'
            || prevStateMeta?.effectiveMode === 'junction'
        );
        await unlinkSymlinkWithLinkany(target);
    } else if (
        classified.kind === 'hardlink'
        || classified.kind === 'managed-clean'
        || classified.kind === 'managed-modified'
    ) {
        prevBackupPath = `${target}.dotany-rollback-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        await fs.move(target, prevBackupPath, { overwrite: true });
    }

    const restorePrevious = async (): Promise<void> => {
        if (await pathExistsNoFollow(target)) {
            await fs.remove(target).catch(() => {});
        }
        if (prevSymlinkRaw !== null) {
            const platform = ctx.linkPrimitives?.platform ?? process.platform;
            if (platform === 'win32' && prevSymlinkWasDir) {
                const restoreJunction = ctx.linkPrimitives?.junction
                    ?? ((src: string, dst: string) => fs.symlink(src, dst, 'junction'));
                await restoreJunction(prevSymlinkRaw, target).catch(async () => {
                    await fs.symlink(prevSymlinkRaw!, target, 'junction').catch(() => {});
                });
            } else {
                await fs.symlink(prevSymlinkRaw, target).catch(() => {});
            }
        } else if (prevBackupPath !== null && (await pathExistsNoFollow(prevBackupPath))) {
            await fs.move(prevBackupPath, target, { overwrite: true }).catch(() => {});
        }
        if (prevStateMeta) {
            await ctx.stateStore.set(stateKey, prevStateMeta).catch(() => {});
        } else {
            await ctx.stateStore.delete(stateKey).catch(() => {});
        }
    };

    const commitCleanup = async (): Promise<void> => {
        if (prevBackupPath !== null && (await pathExistsNoFollow(prevBackupPath))) {
            await fs.remove(prevBackupPath).catch(() => {});
        }
    };

    // 3. Create new link / junction / hardlink / copy and update stateStore
    try {
        const mat = await createLinkWithFallback(
            source,
            target,
            requestedMode,
            ctx.linkPrimitives
        );

        if (mat.effectiveMode === 'copy') {
            await ctx.stateStore.set(stateKey, {
                effectiveMode: 'copy',
                sourcePath: resolvedSource,
                contentHash: mat.contentHash,
            });
        } else if (mat.effectiveMode === 'hardlink') {
            const targetStat = await lstatIfExists(target);
            await ctx.stateStore.set(stateKey, {
                effectiveMode: 'hardlink',
                sourcePath: resolvedSource,
                ...(targetStat && targetStat.isFile() ? { dev: targetStat.dev, ino: targetStat.ino } : {}),
            });
        } else if (prevStateMeta) {
            await ctx.stateStore.delete(stateKey);
        }

        return {
            outcome: 'linked',
            effectiveMode: mat.effectiveMode,
            contentHash: mat.contentHash,
            rollback: {
                commit: commitCleanup,
                restore: restorePrevious,
            },
        };
    } catch (err) {
        await restorePrevious();
        throw err;
    }
}

/**
 * Safely remove a managed target (symlink, junction, or clean managed copy/hardlink).
 * Never removes unmanaged user files; preserves user-modified managed copies unless force is true.
 */
export async function doUnlink(
    ctx: LinkOpsContext,
    target: string,
    options: { force?: boolean; manifestEntry?: ManifestEntry } = {}
): Promise<{ removed: boolean; conflict: boolean }> {
    const stateKey = getStateKey(ctx.targetRoot, target);
    const classified = await classifyExistingTarget(ctx.stateStore, ctx.targetRoot, target, options.manifestEntry);

    if (classified.kind === 'missing') {
        await ctx.stateStore.delete(stateKey);
        return { removed: false, conflict: false };
    }

    if (classified.kind === 'symlink') {
        const removed = await unlinkSymlinkWithLinkany(target);
        await ctx.stateStore.delete(stateKey);
        return { removed, conflict: false };
    }

    if (classified.kind === 'hardlink') {
        await fs.remove(target);
        await ctx.stateStore.delete(stateKey);
        return { removed: true, conflict: false };
    }

    if (classified.kind === 'managed-clean') {
        await fs.remove(target);
        await ctx.stateStore.delete(stateKey);
        return { removed: true, conflict: false };
    }

    if (classified.kind === 'managed-modified') {
        if (options.force) {
            await fs.remove(target);
            await ctx.stateStore.delete(stateKey);
            return { removed: true, conflict: false };
        }
        return { removed: false, conflict: true };
    }

    // Unmanaged user file — never delete
    return { removed: false, conflict: false };
}
