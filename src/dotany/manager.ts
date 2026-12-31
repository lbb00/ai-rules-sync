import fs from 'fs-extra';
import path from 'path';
import chalk from 'chalk';
import type { Stats } from 'fs';
import { uninstall as linkanyUninstall } from 'linkany';
import {
    DotfileCreateOptions,
    LinkResult,
    AddOptions,
    RemoveOptions,
    ApplyResult,
    ManifestEntry,
    StowResult,
    DiffResult,
    StatusEntry,
    StatusResult,
    ManagerImportOptions,
    LinkMode,
    EffectiveLinkMode,
    ManagedLinkMeta,
} from './types.js';
import {
    computeContentHash,
    createLinkWithFallback,
    getDefaultStateFilePath,
    isEffectiveLinkMode,
    isValidLinkMode,
    ManagedLinkStateStore,
} from './link-strategy.js';
import { assertInvariant } from '../invariants.js';
import { getLogger } from '../logger.js';

/**
 * Core dotfile manager: handles cross-platform link creation (symlink / junction / hardlink / copy),
 * managed-copy SHA-256 fingerprint protection, exact rollback, and manifest reads/writes.
 * Works in two modes:
 *   - Stow mode: no manifest, directory is the source of truth
 *   - Manifest mode: manifest tracks all linked entries
 */

async function safeRealpath(p: string): Promise<string> {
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
    | { kind: 'hardlink'; meta: ManagedLinkMeta; sourcePath: string }
    | { kind: 'managed-clean'; meta: ManagedLinkMeta; currentHash: string }
    | { kind: 'managed-modified'; meta: ManagedLinkMeta; currentHash: string }
    | { kind: 'unmanaged' };

interface RollbackHandle {
    commit(): Promise<void>;
    restore(): Promise<void>;
}

interface DoLinkOutcome {
    outcome: 'linked' | 'noop' | 'conflict';
    effectiveMode?: EffectiveLinkMode;
    contentHash?: string;
    rollback?: RollbackHandle;
}

export class DotfileManager {
    private readonly stateStore: ManagedLinkStateStore;

    private get log() {
        return getLogger(this.opts.logger);
    }

    constructor(private opts: DotfileCreateOptions) {
        const resolvedRoot = path.resolve(opts.targetRoot ?? process.cwd());
        const legacyPath = path.join(resolvedRoot, '.dotany-state.json');
        const statePath = opts.stateFile ?? getDefaultStateFilePath(resolvedRoot);
        this.stateStore = new ManagedLinkStateStore(statePath, opts.stateFile ? undefined : legacyPath);
    }

    get targetRoot(): string {
        return this.opts.targetRoot ?? process.cwd();
    }

    get targetDir(): string {
        return this.opts.targetDir;
    }

    get linkMode(): LinkMode {
        return this.opts.linkMode ?? 'auto';
    }

    private resolveLinkMode(targetName: string, alias?: string, explicitMode?: LinkMode): LinkMode {
        if (explicitMode) return explicitMode;
        const perTarget = this.opts.resolveLinkMode?.(targetName, alias);
        if (perTarget) return perTarget;
        return this.opts.linkMode ?? 'auto';
    }

    private getStateKey(targetPath: string): string {
        const resolvedRoot = path.resolve(this.targetRoot);
        const resolvedTarget = path.resolve(targetPath);
        return path.relative(resolvedRoot, resolvedTarget).split(path.sep).join('/');
    }

    private extractManifestManagedMeta(entry?: ManifestEntry): ManagedLinkMeta | null {
        const meta = entry?.meta;
        if (!meta || typeof meta !== 'object') return null;
        if (isEffectiveLinkMode(meta.effectiveMode) && typeof meta.sourcePath === 'string') {
            return {
                effectiveMode: meta.effectiveMode,
                sourcePath: meta.sourcePath,
                ...(typeof meta.contentHash === 'string' ? { contentHash: meta.contentHash } : {}),
            };
        }
        return null;
    }

    private async readManagedMeta(targetPath: string, manifestEntry?: ManifestEntry): Promise<ManagedLinkMeta | null> {
        const fromStore = await this.stateStore.get(this.getStateKey(targetPath));
        if (fromStore) return fromStore;
        return this.extractManifestManagedMeta(manifestEntry);
    }

    private async classifyExistingTarget(
        targetPath: string,
        manifestEntry?: ManifestEntry
    ): Promise<TargetClassification> {
        const st = await this.lstatIfExists(targetPath);
        if (!st) return { kind: 'missing' };

        if (st.isSymbolicLink()) {
            const rawTarget = await fs.readlink(targetPath);
            const resolvedTarget = path.isAbsolute(rawTarget)
                ? path.resolve(rawTarget)
                : path.resolve(path.dirname(targetPath), rawTarget);
            return { kind: 'symlink', rawTarget, resolvedTarget };
        }

        const meta = await this.readManagedMeta(targetPath, manifestEntry);
        if (!meta) {
            return { kind: 'unmanaged' };
        }

        if (meta.effectiveMode === 'hardlink') {
            const srcStat = await this.lstatIfExists(meta.sourcePath);
            if (srcStat && srcStat.isFile() && st.isFile() && st.dev === srcStat.dev && st.ino === srcStat.ino) {
                return { kind: 'hardlink', meta, sourcePath: path.resolve(meta.sourcePath) };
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

    /**
     * Public helper to classify an existing target path (used by dry-run previews so preview == execution).
     */
    async classifyTarget(targetPath: string, manifestEntry?: ManifestEntry): Promise<TargetClassification> {
        return this.classifyExistingTarget(targetPath, manifestEntry);
    }

    /**
     * Link (or materialize via fallback) a single entry and optionally write to manifest (manifest mode).
     * Equivalent to `chezmoi add`.
     */
    async add(name: string, options: AddOptions = {}): Promise<LinkResult> {
        const { alias, targetDir, repoUrl, linkMode: explicitLinkMode, force = false } = options;

        // Resolve source
        const resolved = await this.opts.source.resolve(name, { repoUrl, targetDir });

        // Resolve target name: use override from source, or suffix-aware resolver, or alias/name
        const targetName = resolved.targetName
            ?? (this.opts.resolveTargetName
                ? this.opts.resolveTargetName(name, alias, resolved.suffix)
                : (alias || resolved.name));

        // Determine target directory
        const targetDirPath = targetDir ? path.normalize(targetDir) : this.opts.targetDir;

        const absoluteRoot = path.resolve(this.targetRoot);
        const targetDirAbsolute = path.resolve(absoluteRoot, targetDirPath);
        const targetPath = path.resolve(targetDirAbsolute, targetName);
        await assertSafeTargetPath(absoluteRoot, targetPath);

        const requestedMode = this.resolveLinkMode(targetName, alias, explicitLinkMode);

        // Ensure target directory exists
        await fs.ensureDir(targetDirAbsolute);

        // Materialize link/copy with rollback handle
        const linkOutcome = await this.doLink(resolved.path, targetPath, {
            linkMode: requestedMode,
            force,
        });
        if (linkOutcome.outcome === 'conflict') {
            this.log.warn(chalk.yellow(`Warning: "${targetPath}" exists and is not a clean managed target. Skipping to avoid data loss.`));
            return { sourceName: resolved.name, targetName, linked: false, targetPath };
        }
        this.log.log(chalk.green(`Linked "${resolved.name}" to project as "${targetName}".`));

        // Write to manifest if one is provided; roll back filesystem + state changes if manifest write fails
        if (this.opts.manifest) {
            const meta: Record<string, unknown> = { repoUrl, targetDir, alias };
            if (explicitLinkMode && explicitLinkMode !== 'auto') {
                meta.linkMode = explicitLinkMode;
            }
            if (linkOutcome.effectiveMode && linkOutcome.effectiveMode !== 'symlink') {
                meta.effectiveMode = linkOutcome.effectiveMode;
                meta.sourcePath = path.resolve(resolved.path);
                if (linkOutcome.contentHash) {
                    meta.contentHash = linkOutcome.contentHash;
                }
            }
            const manifestEntry: ManifestEntry = {
                sourceName: name,
                meta,
            };
            try {
                await this.opts.manifest.write(targetName, manifestEntry);
            } catch (err) {
                if (linkOutcome.rollback) {
                    await linkOutcome.rollback.restore();
                }
                throw err;
            }
        }

        if (linkOutcome.rollback) {
            await linkOutcome.rollback.commit();
        }
        assertInvariant(
            await this.pathExistsNoFollow(targetPath),
            'AddPostconditionTargetExists',
            `target "${targetPath}" missing after add()`
        );

        return {
            sourceName: resolved.name,
            targetName,
            linked: true,
            targetPath,
            effectiveMode: linkOutcome.effectiveMode,
            ...(linkOutcome.contentHash ? { contentHash: linkOutcome.contentHash } : {}),
        };
    }

    /**
     * Remove a managed target (symlink, junction, or clean managed copy/hardlink)
     * and optionally delete from manifest.
     * User-modified managed copies are preserved unless options.force is true;
     * unmanaged real user files are never deleted.
     * Equivalent to `chezmoi remove`.
     */
    async remove(alias: string, options: RemoveOptions = {}): Promise<void> {
        const absoluteRoot = path.resolve(this.targetRoot);

        // Get target directory and optional manifest entry
        let targetDirPath = this.opts.targetDir;
        let manifestEntry: ManifestEntry | undefined;
        if (this.opts.manifest) {
            const entries = await this.opts.manifest.readAll();
            manifestEntry = entries[alias];
            if (manifestEntry?.meta?.targetDir) {
                targetDirPath = path.normalize(manifestEntry.meta.targetDir as string);
            }
        }

        const targetDir = path.resolve(absoluteRoot, targetDirPath);
        let targetPath = path.resolve(targetDir, alias);
        await assertSafeTargetPath(absoluteRoot, targetPath);

        if (!await this.pathExistsNoFollow(targetPath)) {
            const found = await this.findWithCommonSuffix(targetDir, alias);
            if (found) {
                targetPath = found;
            }
        }

        const unlinkRes = await this.doUnlink(targetPath, {
            force: options.force,
            manifestEntry,
        });
        if (unlinkRes.removed) {
            this.log.log(chalk.green(`Removed "${alias}" from project.`));
        } else if (unlinkRes.conflict) {
            this.log.warn(chalk.yellow(`Warning: "${targetPath}" has local user modifications and was preserved. Pass force: true to delete a modified managed copy.`));
            // Release management metadata so it becomes an unmanaged user file cleanly
            await this.stateStore.delete(this.getStateKey(targetPath));
        } else {
            this.log.warn(chalk.yellow(`Entry "${alias}" not found in project.`));
        }

        // Remove from manifest
        if (this.opts.manifest) {
            await this.opts.manifest.delete(alias);
        }
    }

    /**
     * Idempotently apply all manifest entries (chezmoi apply semantics).
     * Requires manifest and a source that supports resolveFromManifest().
     */
    async apply(): Promise<ApplyResult> {
        if (!this.opts.manifest) {
            throw new Error('apply() requires a manifest store');
        }

        const entries = await this.opts.manifest.readAll();
        const linked: LinkResult[] = [];
        const skipped: string[] = [];

        for (const [alias, entry] of Object.entries(entries)) {
            try {
                const entryLinkMode = isValidLinkMode(entry.meta?.linkMode) ? entry.meta.linkMode : undefined;
                let result: LinkResult;
                if (this.opts.source.resolveFromManifest) {
                    // Use manifest-aware resolution (supports multi-repo)
                    const resolved = await this.opts.source.resolveFromManifest(entry);
                    const targetName = resolved.targetName
                        ?? (this.opts.resolveTargetName
                            ? this.opts.resolveTargetName(entry.sourceName, alias !== entry.sourceName ? alias : undefined, resolved.suffix)
                            : (alias !== entry.sourceName ? alias : resolved.name));
                    const targetDirPath = entry.meta?.targetDir
                        ? path.normalize(entry.meta.targetDir as string)
                        : this.opts.targetDir;
                    const absoluteRoot = path.resolve(this.targetRoot);
                    const targetDirAbsolute = path.resolve(absoluteRoot, targetDirPath);
                    const targetPath = path.resolve(targetDirAbsolute, targetName);
                    await assertSafeTargetPath(absoluteRoot, targetPath);

                    await fs.ensureDir(targetDirAbsolute);

                    const requestedMode = this.resolveLinkMode(
                        targetName,
                        alias !== entry.sourceName ? alias : undefined,
                        entryLinkMode
                    );
                    const applyLinkOutcome = await this.doLink(resolved.path, targetPath, {
                        linkMode: requestedMode,
                        manifestEntry: entry,
                    });
                    if (applyLinkOutcome.outcome === 'conflict') {
                        linked.push({ sourceName: resolved.name, targetName, linked: false, targetPath });
                        continue;
                    }
                    if (applyLinkOutcome.rollback) {
                        await applyLinkOutcome.rollback.commit();
                    }
                    this.log.log(chalk.green(`Linked "${resolved.name}" to project as "${targetName}".`));
                    result = {
                        sourceName: resolved.name,
                        targetName,
                        linked: true,
                        targetPath,
                        effectiveMode: applyLinkOutcome.effectiveMode,
                        ...(applyLinkOutcome.contentHash ? { contentHash: applyLinkOutcome.contentHash } : {}),
                    };
                } else {
                    // Fall back to add() with manifest entry data
                    result = await this.add(entry.sourceName, {
                        alias: alias !== entry.sourceName ? alias : undefined,
                        targetDir: entry.meta?.targetDir as string | undefined,
                        repoUrl: entry.meta?.repoUrl as string | undefined,
                        linkMode: entryLinkMode,
                    });
                }
                linked.push(result);
            } catch (e) {
                this.log.warn(chalk.yellow(`Skipped "${alias}": ${(e as Error).message}`));
                skipped.push(alias);
            }
        }

        return { linked, skipped };
    }

    /**
     * Stow all files from source into the target directory (stow-style, no manifest).
     * Requires source to implement list().
     */
    async stow(): Promise<StowResult> {
        if (!this.opts.source.list) {
            throw new Error('stow() requires source to implement list()');
        }
        const names = await this.opts.source.list({});
        const results: StowResult = [];
        for (const name of names) {
            const result = await this.add(name);
            results.push(result);
        }
        return results;
    }

    /**
     * Remove all stowed managed targets.
     * If manifest is present, uses manifest entries. Otherwise uses source.list().
     */
    async unstow(options: RemoveOptions = {}): Promise<void> {
        const absoluteRoot = path.resolve(this.targetRoot);
        if (this.opts.manifest) {
            const entries = await this.opts.manifest.readAll();
            for (const alias of Object.keys(entries)) {
                await this.remove(alias, options);
            }
        } else if (this.opts.source.list) {
            const names = await this.opts.source.list({});
            for (const name of names) {
                const targetDirAbsolute = path.resolve(absoluteRoot, this.opts.targetDir);
                const targetPath = path.resolve(targetDirAbsolute, name);
                await assertSafeTargetPath(absoluteRoot, targetPath);
                const res = await this.doUnlink(targetPath, { force: options.force });
                if (res.conflict) {
                    await this.stateStore.delete(this.getStateKey(targetPath));
                }
            }
        } else {
            throw new Error('unstow() requires either manifest or source.list()');
        }
    }

    /**
     * Re-stow: unstow then stow.
     */
    async restow(): Promise<StowResult> {
        await this.unstow();
        return this.stow();
    }

    /**
     * Preview what apply() would do without executing.
     * Requires manifest.
     */
    async diff(): Promise<DiffResult> {
        if (!this.opts.manifest) {
            throw new Error('diff() requires a manifest store');
        }
        const entries = await this.opts.manifest.readAll();
        const absoluteRoot = path.resolve(this.targetRoot);
        const toCreate: string[] = [];
        const toUpdate: string[] = [];
        const toDelete: string[] = [];

        for (const [alias, entry] of Object.entries(entries)) {
            const targetDirPath = entry.meta?.targetDir
                ? path.normalize(entry.meta.targetDir as string)
                : this.opts.targetDir;
            const targetDirAbsolute = path.resolve(absoluteRoot, targetDirPath);
            let targetPath = path.resolve(targetDirAbsolute, alias);
            await assertSafeTargetPath(absoluteRoot, targetPath);

            let lstats = await fs.lstat(targetPath).catch(() => null);
            if (!lstats) {
                // The manifest alias may lack a suffix the adapter appends at
                // link time (e.g. the string-shorthand config format for a
                // suffix-appending adapter) — check suffixed variants before
                // concluding the entry is actually missing.
                const found = await this.findWithCommonSuffix(targetDirAbsolute, alias);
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
                if (this.opts.source.resolveFromManifest) {
                    const resolved = await this.opts.source.resolveFromManifest(entry);
                    expectedSource = resolved.path;
                } else {
                    const resolved = await this.opts.source.resolve(entry.sourceName, {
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
            const classified = await this.classifyExistingTarget(targetPath, entry);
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
    async status(): Promise<StatusResult> {
        if (!this.opts.manifest) {
            throw new Error('status() requires a manifest store');
        }
        const entries = await this.opts.manifest.readAll();
        const absoluteRoot = path.resolve(this.targetRoot);
        const statusEntries: StatusEntry[] = [];

        for (const [alias, entry] of Object.entries(entries)) {
            const targetDirPath = entry.meta?.targetDir
                ? path.normalize(entry.meta.targetDir as string)
                : this.opts.targetDir;
            const targetDirAbsolute = path.resolve(absoluteRoot, targetDirPath);
            let targetPath = path.resolve(targetDirAbsolute, alias);
            await assertSafeTargetPath(absoluteRoot, targetPath);

            let lstats = await fs.lstat(targetPath).catch(() => null);
            if (!lstats) {
                const found = await this.findWithCommonSuffix(targetDirAbsolute, alias);
                if (found) {
                    await assertSafeTargetPath(absoluteRoot, found);
                    targetPath = found;
                    lstats = await fs.lstat(targetPath).catch(() => null);
                }
            }

            const classified = await this.classifyExistingTarget(targetPath, entry);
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

    /**
     * Import a file into the source and replace it with a managed link (or fallback copy/hardlink).
     * Pure filesystem operation — no git logic.
     * Requires source to implement destinationPath().
     */
    async import(targetFilePath: string, name: string, options: ManagerImportOptions = {}): Promise<LinkResult> {
        const { force = false, alias, repoUrl, linkMode: explicitLinkMode } = options;

        // Validate: file must exist and not be a symlink
        if (!await fs.pathExists(targetFilePath)) {
            throw new Error(`File "${targetFilePath}" does not exist.`);
        }
        const stats = await fs.lstat(targetFilePath);
        if (stats.isSymbolicLink()) {
            throw new Error(`"${targetFilePath}" is already a symlink (already managed).`);
        }

        if (!this.opts.source.destinationPath) {
            throw new Error('import() requires source to implement destinationPath()');
        }
        const sourcePath = await this.opts.source.destinationPath(name);

        // Handle existing destination — back up before overwriting so rollback is exact
        const hadExistingSource = await fs.pathExists(sourcePath);
        let sourceBackupPath: string | null = null;
        if (hadExistingSource && !force) {
            throw new Error(`"${name}" already exists at ${sourcePath}. Use force: true to overwrite.`);
        }

        const targetName = alias || path.basename(targetFilePath);
        const requestedMode = this.resolveLinkMode(targetName, alias, explicitLinkMode);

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
            this.log.log(chalk.green(`Copied "${name}" to source.`));

            // Remove original and replace with link — roll back both targetFilePath and sourcePath on failure
            await fs.remove(targetFilePath);
            linkOutcome = await this.doLink(sourcePath, targetFilePath, { linkMode: requestedMode });
            this.log.log(chalk.green(`Linked "${name}" back to "${targetFilePath}".`));

            // Write to manifest if one is provided
            if (this.opts.manifest) {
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
                await this.opts.manifest.write(targetName, manifestEntry);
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
                const cur = await this.lstatIfExists(targetFilePath);
                if (cur?.isSymbolicLink()) {
                    await fs.remove(targetFilePath).catch(() => {});
                }
            }
            if (!await this.pathExistsNoFollow(targetFilePath) && copiedToSource && await fs.pathExists(sourcePath)) {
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

    /**
     * Read all manifest entries.
     */
    async readManifest(): Promise<Record<string, ManifestEntry>> {
        if (!this.opts.manifest) return {};
        return this.opts.manifest.readAll();
    }

    /**
     * Materialize source -> target using the configured LinkMode and fallback chain.
     * Returns an exact RollbackHandle when outcome is 'linked' so callers (e.g. add/import)
     * can restore pre-operation state cleanly if a subsequent manifest write fails.
     */
    private async doLink(
        source: string,
        target: string,
        options: { linkMode?: LinkMode; force?: boolean; manifestEntry?: ManifestEntry } = {}
    ): Promise<DoLinkOutcome> {
        const requestedMode = options.linkMode ?? this.opts.linkMode ?? 'auto';
        const force = options.force ?? false;
        const stateKey = this.getStateKey(target);
        const resolvedSource = path.resolve(source);

        const classified = await this.classifyExistingTarget(target, options.manifestEntry);
        const prevStateMeta = await this.stateStore.get(stateKey);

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
            if (wantsHardlink && path.resolve(classified.sourcePath) === resolvedSource) {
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
            await this.unlinkSymlinkWithLinkany(target);
        } else if (
            classified.kind === 'hardlink'
            || classified.kind === 'managed-clean'
            || classified.kind === 'managed-modified'
        ) {
            prevBackupPath = `${target}.dotany-rollback-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
            await fs.move(target, prevBackupPath, { overwrite: true });
        }

        const restorePrevious = async (): Promise<void> => {
            if (await this.pathExistsNoFollow(target)) {
                await fs.remove(target).catch(() => {});
            }
            if (prevSymlinkRaw !== null) {
                const platform = this.opts.linkPrimitives?.platform ?? process.platform;
                if (platform === 'win32' && prevSymlinkWasDir) {
                    const restoreJunction = this.opts.linkPrimitives?.junction
                        ?? ((src: string, dst: string) => fs.symlink(src, dst, 'junction'));
                    await restoreJunction(prevSymlinkRaw, target).catch(async () => {
                        await fs.symlink(prevSymlinkRaw!, target, 'junction').catch(() => {});
                    });
                } else {
                    await fs.symlink(prevSymlinkRaw, target).catch(() => {});
                }
            } else if (prevBackupPath !== null && (await this.pathExistsNoFollow(prevBackupPath))) {
                await fs.move(prevBackupPath, target, { overwrite: true }).catch(() => {});
            }
            if (prevStateMeta) {
                await this.stateStore.set(stateKey, prevStateMeta).catch(() => {});
            } else {
                await this.stateStore.delete(stateKey).catch(() => {});
            }
        };

        const commitCleanup = async (): Promise<void> => {
            if (prevBackupPath !== null && (await this.pathExistsNoFollow(prevBackupPath))) {
                await fs.remove(prevBackupPath).catch(() => {});
            }
        };

        // 3. Create new link / junction / hardlink / copy and update stateStore
        try {
            const mat = await createLinkWithFallback(
                source,
                target,
                requestedMode,
                this.opts.linkPrimitives
            );

            if (mat.effectiveMode === 'copy') {
                await this.stateStore.set(stateKey, {
                    effectiveMode: 'copy',
                    sourcePath: resolvedSource,
                    contentHash: mat.contentHash,
                });
            } else if (mat.effectiveMode === 'hardlink') {
                await this.stateStore.set(stateKey, {
                    effectiveMode: 'hardlink',
                    sourcePath: resolvedSource,
                });
            } else if (prevStateMeta) {
                await this.stateStore.delete(stateKey);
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
    private async doUnlink(
        target: string,
        options: { force?: boolean; manifestEntry?: ManifestEntry } = {}
    ): Promise<{ removed: boolean; conflict: boolean }> {
        const stateKey = this.getStateKey(target);
        const classified = await this.classifyExistingTarget(target, options.manifestEntry);

        if (classified.kind === 'missing') {
            await this.stateStore.delete(stateKey);
            return { removed: false, conflict: false };
        }

        if (classified.kind === 'symlink') {
            const removed = await this.unlinkSymlinkWithLinkany(target);
            await this.stateStore.delete(stateKey);
            return { removed, conflict: false };
        }

        if (classified.kind === 'hardlink') {
            await fs.remove(target);
            await this.stateStore.delete(stateKey);
            return { removed: true, conflict: false };
        }

        if (classified.kind === 'managed-clean') {
            await fs.remove(target);
            await this.stateStore.delete(stateKey);
            return { removed: true, conflict: false };
        }

        if (classified.kind === 'managed-modified') {
            if (options.force) {
                await fs.remove(target);
                await this.stateStore.delete(stateKey);
                return { removed: true, conflict: false };
            }
            return { removed: false, conflict: true };
        }

        // Unmanaged user file — never delete
        return { removed: false, conflict: false };
    }

    private async findWithCommonSuffix(targetDir: string, alias: string): Promise<string | undefined> {
        const suffixes = this.opts.knownSuffixes ?? [];
        for (const suffix of suffixes) {
            if (!alias.endsWith(suffix)) {
                const candidate = path.join(targetDir, `${alias}${suffix}`);
                if (await this.pathExistsNoFollow(candidate)) return candidate;
            }
        }
        return undefined;
    }

    private async lstatIfExists(target: string): Promise<Stats | null> {
        try {
            return await fs.lstat(target);
        } catch {
            return null;
        }
    }

    private async pathExistsNoFollow(target: string): Promise<boolean> {
        return (await this.lstatIfExists(target)) !== null;
    }

    private async unlinkSymlinkWithLinkany(target: string): Promise<boolean> {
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
}
