import fs from 'fs-extra';
import path from 'path';
import type {
    DiffResult,
    DotfileCreateOptions,
    EffectiveLinkMode,
    StatusEntry,
    StatusResult,
} from './types.js';
import {
    computeContentHash,
    isEffectiveLinkMode,
    type ManagedLinkStateStore,
} from './link-strategy.js';
import {
    assertSafeTargetPath,
    classifyExistingTarget,
    findWithCommonSuffix,
} from './target-safety.js';

export interface QueryOpsContext {
    opts: DotfileCreateOptions;
    targetRoot: string;
    stateStore: ManagedLinkStateStore;
}

/**
 * Compute differences between manifest and filesystem.
 * Requires manifest.
 */
export async function computeDiff(ctx: QueryOpsContext): Promise<DiffResult> {
    if (!ctx.opts.manifest) {
        throw new Error('diff() requires a manifest store');
    }
    const entries = await ctx.opts.manifest.readAll();
    const absoluteRoot = path.resolve(ctx.targetRoot);
    const toCreate: string[] = [];
    const toUpdate: string[] = [];
    const toDelete: string[] = [];

    for (const [alias, entry] of Object.entries(entries)) {
        const targetDirPath = entry.meta?.targetDir
            ? path.normalize(entry.meta.targetDir as string)
            : ctx.opts.targetDir;
        const targetDirAbsolute = path.resolve(absoluteRoot, targetDirPath);
        let targetPath = path.resolve(targetDirAbsolute, alias);
        await assertSafeTargetPath(absoluteRoot, targetPath);

        let lstats = await fs.lstat(targetPath).catch(() => null);
        if (!lstats) {
            const found = await findWithCommonSuffix(targetDirAbsolute, alias, ctx.opts.knownSuffixes);
            if (found) {
                await assertSafeTargetPath(absoluteRoot, found);
                targetPath = found;
                lstats = await fs.lstat(targetPath).catch(() => null);
            }
        }
        if (!lstats) {
            toCreate.push(alias);
            continue;
        }

        // Resolve expected source
        let expectedSource: string;
        try {
            if (ctx.opts.source.resolveFromManifest) {
                const resolved = await ctx.opts.source.resolveFromManifest(entry);
                expectedSource = resolved.path;
            } else {
                const resolved = await ctx.opts.source.resolve(entry.sourceName, {
                    repoUrl: entry.meta?.repoUrl as string | undefined,
                    targetDir: entry.meta?.targetDir as string | undefined,
                });
                expectedSource = resolved.path;
            }
        } catch {
            toUpdate.push(alias);
            continue;
        }

        if (lstats.isSymbolicLink()) {
            try {
                const currentTargetRaw = await fs.readlink(targetPath);
                const currentTargetAbs = path.isAbsolute(currentTargetRaw)
                    ? currentTargetRaw
                    : path.resolve(path.dirname(targetPath), currentTargetRaw);
                const [currentReal, expectedReal] = await Promise.all([
                    fs.realpath(currentTargetAbs),
                    fs.realpath(expectedSource),
                ]);
                if (currentReal !== expectedReal) {
                    toUpdate.push(alias);
                }
            } catch {
                toUpdate.push(alias);
            }
            continue;
        }

        // Non-symlink target: check hardlink inode identity or managed copy fingerprint
        const classified = await classifyExistingTarget(ctx.stateStore, ctx.targetRoot, targetPath, entry);
        if (classified.kind === 'hardlink') {
            try {
                const expStat = await fs.lstat(expectedSource);
                if (
                    path.resolve(classified.sourcePath) !== path.resolve(expectedSource)
                    || lstats.dev !== expStat.dev
                    || lstats.ino !== expStat.ino
                ) {
                    toUpdate.push(alias);
                }
            } catch {
                toUpdate.push(alias);
            }
        } else if (classified.kind === 'managed-clean') {
            try {
                const expectedHash = await computeContentHash(expectedSource);
                if (
                    classified.currentHash !== expectedHash
                    || path.resolve(classified.meta.sourcePath) !== path.resolve(expectedSource)
                ) {
                    toUpdate.push(alias);
                }
            } catch {
                toUpdate.push(alias);
            }
        } else {
            // managed-modified or unmanaged -> conflict
            toUpdate.push(alias);
        }
    }

    return { toCreate, toUpdate, toDelete };
}

/**
 * Return link status for each manifest entry.
 * Requires manifest.
 */
export async function computeStatus(ctx: QueryOpsContext): Promise<StatusResult> {
    if (!ctx.opts.manifest) {
        throw new Error('status() requires a manifest store');
    }
    const entries = await ctx.opts.manifest.readAll();
    const absoluteRoot = path.resolve(ctx.targetRoot);
    const statusEntries: StatusEntry[] = [];

    for (const [alias, entry] of Object.entries(entries)) {
        const targetDirPath = entry.meta?.targetDir
            ? path.normalize(entry.meta.targetDir as string)
            : ctx.opts.targetDir;
        const targetDirAbsolute = path.resolve(absoluteRoot, targetDirPath);
        let targetPath = path.resolve(targetDirAbsolute, alias);
        await assertSafeTargetPath(absoluteRoot, targetPath);

        let lstats = await fs.lstat(targetPath).catch(() => null);
        if (!lstats) {
            const found = await findWithCommonSuffix(targetDirAbsolute, alias, ctx.opts.knownSuffixes);
            if (found) {
                await assertSafeTargetPath(absoluteRoot, found);
                targetPath = found;
                lstats = await fs.lstat(targetPath).catch(() => null);
            }
        }

        const classified = await classifyExistingTarget(ctx.stateStore, ctx.targetRoot, targetPath, entry);
        let status: 'linked' | 'missing' | 'conflict';
        let effectiveMode: EffectiveLinkMode | undefined;
        if (classified.kind === 'missing') {
            status = 'missing';
        } else if (classified.kind === 'symlink') {
            status = 'linked';
            const storedMode = isEffectiveLinkMode(entry.meta?.effectiveMode) ? entry.meta.effectiveMode : undefined;
            effectiveMode = storedMode === 'junction' ? 'junction' : 'symlink';
        } else if (classified.kind === 'hardlink') {
            status = 'linked';
            effectiveMode = 'hardlink';
        } else if (classified.kind === 'managed-clean') {
            status = 'linked';
            effectiveMode = classified.meta.effectiveMode;
        } else if (classified.kind === 'managed-modified') {
            status = 'conflict';
            effectiveMode = classified.meta.effectiveMode;
        } else {
            status = 'conflict';
        }

        statusEntries.push({
            alias,
            sourceName: entry.sourceName,
            targetPath,
            status,
            ...(effectiveMode ? { effectiveMode } : {}),
        });
    }

    return { entries: statusEntries };
}
