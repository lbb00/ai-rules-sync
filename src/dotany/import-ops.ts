import fs from 'fs-extra';
import path from 'path';
import chalk from 'chalk';
import type {
    DotfileCreateOptions,
    DotfileLogger,
    LinkMode,
    LinkResult,
    ManagerImportOptions,
    ManifestEntry,
} from './types.js';
import { assertInvariant } from '../invariants.js';
import { doLink, type DoLinkOutcome, type LinkOpsContext } from './link-ops.js';
import { lstatIfExists, pathExistsNoFollow } from './target-safety.js';

export interface ImportOpsContext {
    opts: DotfileCreateOptions;
    linkCtx: LinkOpsContext;
    log: DotfileLogger;
    resolveLinkMode: (targetName: string, alias?: string, explicitMode?: LinkMode) => LinkMode;
}

/**
 * Import a file into the source and replace it with a managed link (or fallback copy/hardlink).
 * Pure filesystem operation — no git logic.
 * Requires source to implement destinationPath().
 */
export async function importTarget(
    ctx: ImportOpsContext,
    targetFilePath: string,
    name: string,
    options: ManagerImportOptions = {}
): Promise<LinkResult> {
    const { force = false, alias, repoUrl, linkMode: explicitLinkMode } = options;

    // Validate: file must exist and not be a symlink
    if (!await fs.pathExists(targetFilePath)) {
        throw new Error(`File "${targetFilePath}" does not exist.`);
    }
    const stats = await fs.lstat(targetFilePath);
    if (stats.isSymbolicLink()) {
        throw new Error(`"${targetFilePath}" is already a symlink (already managed).`);
    }

    if (!ctx.opts.source.destinationPath) {
        throw new Error('import() requires source to implement destinationPath()');
    }
    const sourcePath = await ctx.opts.source.destinationPath(name);

    // Handle existing destination — back up before overwriting so rollback is exact
    const hadExistingSource = await fs.pathExists(sourcePath);
    let sourceBackupPath: string | null = null;
    if (hadExistingSource && !force) {
        throw new Error(`"${name}" already exists at ${sourcePath}. Use force: true to overwrite.`);
    }

    const targetName = alias || path.basename(targetFilePath);
    const requestedMode = ctx.resolveLinkMode(targetName, alias, explicitLinkMode);

    let linkOutcome: DoLinkOutcome | null = null;
    let copiedToSource = false;
    try {
        if (hadExistingSource) {
            // Atomic rename preserves original inode so existing hardlinks survive rollback intact
            sourceBackupPath = `${sourcePath}.ais-backup-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
            await fs.move(sourcePath, sourceBackupPath, { overwrite: true });
        }

        // Ensure destination directory exists
        await fs.ensureDir(path.dirname(sourcePath));

        // Copy to source location
        await fs.copy(targetFilePath, sourcePath);
        copiedToSource = true;
        ctx.log.log(chalk.green(`Copied "${name}" to source.`));

        // Remove original and replace with link — roll back both targetFilePath and sourcePath on failure
        await fs.remove(targetFilePath);
        linkOutcome = await doLink(ctx.linkCtx, sourcePath, targetFilePath, { linkMode: requestedMode });
        ctx.log.log(chalk.green(`Linked "${name}" back to "${targetFilePath}".`));

        // Write to manifest if one is provided
        if (ctx.opts.manifest) {
            const meta: Record<string, unknown> = { alias, repoUrl };
            if (explicitLinkMode && explicitLinkMode !== 'auto') {
                meta.linkMode = explicitLinkMode;
            }
            if (linkOutcome.effectiveMode && linkOutcome.effectiveMode !== 'symlink') {
                meta.effectiveMode = linkOutcome.effectiveMode;
                meta.sourcePath = path.resolve(sourcePath);
                if (linkOutcome.contentHash) {
                    meta.contentHash = linkOutcome.contentHash;
                }
            }
            const manifestEntry: ManifestEntry = {
                sourceName: name,
                meta,
            };
            await ctx.opts.manifest.write(targetName, manifestEntry);
        }

        if (linkOutcome.rollback) {
            await linkOutcome.rollback.commit();
        }
        if (sourceBackupPath) {
            await fs.remove(sourceBackupPath).catch(() => {});
            assertInvariant(
                !(await fs.pathExists(sourceBackupPath)),
                'NoLeakedBackupsWhenIdle',
                `backup "${sourceBackupPath}" remained after import()`
            );
        }

        return {
            sourceName: name,
            targetName,
            linked: true,
            targetPath: targetFilePath,
            effectiveMode: linkOutcome.effectiveMode,
            ...(linkOutcome.contentHash ? { contentHash: linkOutcome.contentHash } : {}),
        };
    } catch (err) {
        // Roll back: undo link/copy + stateStore entry and restore user file from sourcePath
        if (linkOutcome?.rollback) {
            await linkOutcome.rollback.restore();
        } else {
            const cur = await lstatIfExists(targetFilePath);
            if (cur?.isSymbolicLink()) {
                await fs.remove(targetFilePath).catch(() => {});
            }
        }
        if (!await pathExistsNoFollow(targetFilePath) && copiedToSource && await fs.pathExists(sourcePath)) {
            await fs.copy(sourcePath, targetFilePath).catch(() => {});
        }
        // Restore sourcePath to its exact pre-import state
        if (sourceBackupPath && await fs.pathExists(sourceBackupPath)) {
            await fs.remove(sourcePath).catch(() => {});
            await fs.move(sourceBackupPath, sourcePath, { overwrite: true }).catch(() => {});
        } else if (!hadExistingSource) {
            await fs.remove(sourcePath).catch(() => {});
        }
        throw err;
    }
}
