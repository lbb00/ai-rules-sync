import fs from 'fs-extra';
import path from 'path';
import chalk from 'chalk';
import {
    DotfileCreateOptions,
    LinkResult,
    AddOptions,
    RemoveOptions,
    DotfileRemoveResult,
    ApplyOptions,
    ApplyResult,
    ManifestEntry,
    StowResult,
    DiffResult,
    StatusResult,
    ManagerImportOptions,
    LinkMode,
} from './types.js';
import {
    getDefaultStateFilePath,
    isValidLinkMode,
    ManagedLinkStateStore,
} from './link-strategy.js';
import { assertInvariant } from '../invariants.js';
import { getLogger } from '../logger.js';
import {
    assertSafeTargetPath,
    classifyExistingTarget,
    findWithCommonSuffix,
    pathExistsNoFollow,
    type TargetClassification,
} from './target-safety.js';
import { doLink, doUnlink, type LinkOpsContext } from './link-ops.js';
import { computeDiff, computeStatus, type QueryOpsContext } from './query-ops.js';
import { importTarget } from './import-ops.js';

export { assertSafeTargetPath };
export type { TargetClassification };

/**
 * Core dotfile manager facade: orchestrates cross-platform link creation
 * (symlink / junction / hardlink / copy), managed-copy SHA-256 fingerprint
 * protection, exact rollback, and manifest reads/writes.
 * Works in two modes:
 *   - Stow mode: no manifest, directory is the source of truth
 *   - Manifest mode: manifest tracks all linked entries
 */
export class DotfileManager {
    private readonly stateStore: ManagedLinkStateStore;

    private get log() {
        return getLogger(this.opts.logger);
    }

    private get linkCtx(): LinkOpsContext {
        return {
            stateStore: this.stateStore,
            targetRoot: this.targetRoot,
            defaultLinkMode: this.opts.linkMode,
            linkPrimitives: this.opts.linkPrimitives,
        };
    }

    private get queryCtx(): QueryOpsContext {
        return {
            opts: this.opts,
            targetRoot: this.targetRoot,
            stateStore: this.stateStore,
        };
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

    /**
     * Public helper to classify an existing target path (used by dry-run previews so preview == execution).
     */
    async classifyTarget(targetPath: string, manifestEntry?: ManifestEntry): Promise<TargetClassification> {
        return classifyExistingTarget(this.stateStore, this.targetRoot, targetPath, manifestEntry);
    }

    /**
     * Link (or materialize via fallback) a single entry and optionally write to manifest (manifest mode).
     * Equivalent to `chezmoi add`.
     */
    async add(name: string, options: AddOptions = {}): Promise<LinkResult> {
        const resolved = await this.opts.source.resolve(name, {
            repoUrl: options.repoUrl,
            targetDir: options.targetDir,
        });

        let targetName: string;
        if (resolved.targetName) {
            targetName = resolved.targetName;
        } else if (this.opts.resolveTargetName) {
            targetName = this.opts.resolveTargetName(name, options.alias, resolved.suffix);
        } else {
            targetName = options.alias || name;
        }

        const absoluteRoot = path.resolve(this.targetRoot);
        const targetDirPath = options.targetDir ? path.normalize(options.targetDir) : this.opts.targetDir;
        const targetDirAbsolute = path.resolve(absoluteRoot, targetDirPath);
        const targetPath = path.resolve(targetDirAbsolute, targetName);
        await assertSafeTargetPath(absoluteRoot, targetPath);

        await fs.ensureDir(targetDirAbsolute);

        const requestedMode = this.resolveLinkMode(targetName, options.alias, options.linkMode);
        const existingEntries = this.opts.manifest ? await this.opts.manifest.readAll().catch(() => ({} as Record<string, ManifestEntry>)) : {};
        const existingEntry = existingEntries[targetName] ?? (options.alias ? existingEntries[options.alias] : undefined);

        const outcome = await doLink(this.linkCtx, resolved.path, targetPath, {
            linkMode: requestedMode,
            force: options.force,
            manifestEntry: existingEntry,
        });

        if (outcome.outcome === 'conflict') {
            this.log.warn(chalk.yellow(`Warning: "${targetPath}" exists and is not a clean managed target. Skipping to avoid data loss.`));
            return { sourceName: resolved.name, targetName, linked: false, targetPath };
        }
        this.log.log(chalk.green(`Linked "${resolved.name}" to project as "${targetName}".`));

        // Write to manifest if one is provided; roll back target & stateStore on failure
        if (this.opts.manifest) {
            const meta: Record<string, unknown> = {
                repoUrl: options.repoUrl,
                targetDir: options.targetDir,
            };
            if (options.linkMode && options.linkMode !== 'auto') {
                meta.linkMode = options.linkMode;
            }
            if (outcome.effectiveMode && outcome.effectiveMode !== 'symlink') {
                meta.effectiveMode = outcome.effectiveMode;
                meta.sourcePath = path.resolve(resolved.path);
                if (outcome.contentHash) {
                    meta.contentHash = outcome.contentHash;
                }
            }
            const manifestEntry: ManifestEntry = {
                sourceName: resolved.name,
                meta,
            };
            try {
                await this.opts.manifest.write(targetName, manifestEntry);
            } catch (err) {
                if (outcome.rollback) {
                    await outcome.rollback.restore();
                }
                throw err;
            }
        }

        if (outcome.rollback) {
            await outcome.rollback.commit();
        }

        assertInvariant(
            await pathExistsNoFollow(targetPath),
            'ManifestImpliesManagedTarget',
            `target "${targetPath}" missing immediately after add()`
        );

        return {
            sourceName: resolved.name,
            targetName,
            linked: true,
            targetPath,
            effectiveMode: outcome.effectiveMode,
            ...(outcome.contentHash ? { contentHash: outcome.contentHash } : {}),
        };
    }

    /**
     * Remove a linked entry and optionally delete from manifest.
     * Never deletes unmanaged user files; preserves user-modified managed copies unless force is true.
     */
    async remove(alias: string, options: RemoveOptions = {}): Promise<DotfileRemoveResult> {
        const absoluteRoot = path.resolve(this.targetRoot);
        let targetDirPath = this.opts.targetDir;
        let manifestEntry: ManifestEntry | undefined;

        if (this.opts.manifest) {
            const entries = await this.opts.manifest.readAll();
            manifestEntry = entries[alias];
            if (manifestEntry?.meta?.targetDir) {
                targetDirPath = path.normalize(manifestEntry.meta.targetDir as string);
            }
        }

        const targetDirAbsolute = path.resolve(absoluteRoot, targetDirPath);
        let targetPath = path.resolve(targetDirAbsolute, alias);
        await assertSafeTargetPath(absoluteRoot, targetPath);

        // If exact path doesn't exist, check with common suffixes
        if (!await pathExistsNoFollow(targetPath)) {
            const found = await findWithCommonSuffix(targetDirAbsolute, alias, this.opts.knownSuffixes);
            if (found) {
                await assertSafeTargetPath(absoluteRoot, found);
                targetPath = found;
            }
        }

        const res = await doUnlink(this.linkCtx, targetPath, {
            force: options.force,
            manifestEntry,
        });
        if (res.removed) {
            this.log.log(chalk.green(`Removed "${alias}" from project.`));
        } else if (res.conflict) {
            this.log.warn(chalk.yellow(`Warning: "${targetPath}" has local user modifications and was preserved. Pass force: true to delete a modified managed copy.`));
            return { removed: false, conflict: true, targetPath };
        } else if (!await pathExistsNoFollow(targetPath)) {
            this.log.warn(chalk.yellow(`Entry "${alias}" not found in project.`));
        }

        if (this.opts.manifest) {
            await this.opts.manifest.delete(alias);
        }
        return { removed: res.removed, conflict: false, targetPath };
    }

    /**
     * Reconcile all entries in manifest to filesystem.
     * Equivalent to `chezmoi apply`.
     */
    async apply(options: ApplyOptions = {}): Promise<ApplyResult> {
        if (!this.opts.manifest) {
            throw new Error('apply() requires a manifest store');
        }
        const entries = await this.opts.manifest.readAll();
        const linked: LinkResult[] = [];
        const skipped: string[] = [];
        const errors: Array<{ alias: string; error: string }> = [];

        for (const [alias, entry] of Object.entries(entries)) {
            try {
                const entryLinkMode = isValidLinkMode(entry.meta?.linkMode) ? entry.meta.linkMode : undefined;
                const effectiveLinkMode = options.linkMode ?? entryLinkMode;
                let result: LinkResult;
                if (this.opts.source.resolveFromManifest) {
                    const resolved = await this.opts.source.resolveFromManifest(entry);
                    const targetName = resolved.targetName ?? (this.opts.resolveTargetName
                        ? this.opts.resolveTargetName(entry.sourceName, alias, resolved.suffix)
                        : alias);
                    const absoluteRoot = path.resolve(this.targetRoot);
                    const targetDirPath = entry.meta?.targetDir
                        ? path.normalize(entry.meta.targetDir as string)
                        : this.opts.targetDir;
                    const targetDirAbsolute = path.resolve(absoluteRoot, targetDirPath);
                    const targetPath = path.resolve(targetDirAbsolute, targetName);
                    await assertSafeTargetPath(absoluteRoot, targetPath);
                    await fs.ensureDir(targetDirAbsolute);

                    const requestedMode = this.resolveLinkMode(targetName, alias, effectiveLinkMode);
                    const outcome = await doLink(this.linkCtx, resolved.path, targetPath, {
                        linkMode: requestedMode,
                        manifestEntry: entry,
                    });
                    if (outcome.outcome === 'conflict') {
                        result = { sourceName: resolved.name, targetName, linked: false, targetPath };
                    } else {
                        if (outcome.rollback) {
                            await outcome.rollback.commit();
                        }
                        this.log.log(chalk.green(`Linked "${resolved.name}" to project as "${targetName}".`));
                        result = {
                            sourceName: resolved.name,
                            targetName,
                            linked: true,
                            targetPath,
                            effectiveMode: outcome.effectiveMode,
                            ...(outcome.contentHash ? { contentHash: outcome.contentHash } : {}),
                        };
                    }
                } else {
                    result = await this.add(entry.sourceName, {
                        alias: alias !== entry.sourceName ? alias : undefined,
                        repoUrl: entry.meta?.repoUrl as string | undefined,
                        targetDir: entry.meta?.targetDir as string | undefined,
                        linkMode: effectiveLinkMode,
                    });
                }
                linked.push(result);
            } catch (e) {
                const message = (e as Error).message;
                this.log.warn(chalk.yellow(`Skipped "${alias}": ${message}`));
                skipped.push(alias);
                errors.push({ alias, error: message });
            }
        }

        return errors.length > 0 ? { linked, skipped, errors } : { linked, skipped };
    }

    /**
     * Link all items from source directory to target directory (stow mode).
     * Equivalent to `stow <pkg>`.
     */
    async stow(): Promise<StowResult> {
        if (!this.opts.source.list) {
            throw new Error('stow() requires source to implement list()');
        }
        const items = await this.opts.source.list({});
        const results: LinkResult[] = [];
        for (const item of items) {
            const result = await this.add(item);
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
                const res = await doUnlink(this.linkCtx, targetPath, { force: options.force });
                if (res.conflict) {
                    this.log.warn(chalk.yellow(`Warning: "${targetPath}" has local user modifications and was preserved. Pass force: true to delete a modified managed copy.`));
                }
            }
        } else {
            throw new Error('unstow() requires either manifest or source.list()');
        }
    }

    /**
     * Re-link everything: unstow then stow.
     * Equivalent to `stow -R <pkg>`.
     */
    async restow(): Promise<StowResult> {
        await this.unstow();
        return this.stow();
    }

    /**
     * Compute differences between manifest and filesystem.
     * Requires manifest.
     */
    async diff(): Promise<DiffResult> {
        return computeDiff(this.queryCtx);
    }

    /**
     * Return link status for each manifest entry.
     * Requires manifest.
     */
    async status(): Promise<StatusResult> {
        return computeStatus(this.queryCtx);
    }

    /**
     * Import a file into the source and replace it with a managed link (or fallback copy/hardlink).
     * Pure filesystem operation — no git logic.
     * Requires source to implement destinationPath().
     */
    async import(targetFilePath: string, name: string, options: ManagerImportOptions = {}): Promise<LinkResult> {
        return importTarget(
            {
                opts: this.opts,
                linkCtx: this.linkCtx,
                log: this.log,
                resolveLinkMode: this.resolveLinkMode.bind(this),
            },
            targetFilePath,
            name,
            options
        );
    }

    /**
     * Read all manifest entries.
     */
    async readManifest(): Promise<Record<string, ManifestEntry>> {
        if (!this.opts.manifest) return {};
        return this.opts.manifest.readAll();
    }
}
