import fs from 'fs-extra';
import path from 'path';
import chalk from 'chalk';
import type { Stats } from 'fs';
import { add as linkanyAdd, uninstall as linkanyUninstall } from 'linkany';
import { DotfileCreateOptions, LinkResult, AddOptions, ApplyResult, ManifestEntry, StowResult, DiffResult, StatusEntry, StatusResult, ManagerImportOptions } from './types.js';

/**
 * Core dotfile manager: handles symlink creation and manifest reads/writes.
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

export class DotfileManager {
    constructor(private opts: DotfileCreateOptions) {}

    get targetRoot(): string {
        return this.opts.targetRoot ?? process.cwd();
    }

    get targetDir(): string {
        return this.opts.targetDir;
    }

    /**
     * Link a single file and optionally write to manifest (manifest mode).
     * Equivalent to `chezmoi add`.
     */
    async add(name: string, options: AddOptions = {}): Promise<LinkResult> {
        const { alias, targetDir, repoUrl } = options;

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

        // Snapshot pre-existing symlink state for rollback if manifest.write fails
        const prevStats = await this.lstatIfExists(targetPath);
        const prevSymlinkTarget = prevStats?.isSymbolicLink()
            ? await fs.readlink(targetPath)
            : null;

        // Ensure target directory exists
        await fs.ensureDir(targetDirAbsolute);

        // Create symlink
        const linkResult = await this.doLink(resolved.path, targetPath);
        if (linkResult === 'conflict') {
            console.log(chalk.yellow(`Warning: "${targetPath}" exists and is not a symlink. Skipping to avoid data loss.`));
            return { sourceName: resolved.name, targetName, linked: false, targetPath };
        }
        console.log(chalk.green(`Linked "${resolved.name}" to project as "${targetName}".`));

        // Write to manifest if one is provided; roll back filesystem change if manifest write fails
        if (this.opts.manifest) {
            const manifestEntry: ManifestEntry = {
                sourceName: name,
                meta: { repoUrl, targetDir, alias },
            };
            try {
                await this.opts.manifest.write(targetName, manifestEntry);
            } catch (err) {
                if (linkResult === 'linked') {
                    await this.restoreSymlinkState(targetPath, prevSymlinkTarget);
                }
                throw err;
            }
        }

        return { sourceName: resolved.name, targetName, linked: true, targetPath };
    }

    /**
     * Remove a symlink and optionally delete from manifest.
     * Equivalent to `chezmoi remove`.
     */
    async remove(alias: string): Promise<void> {
        const absoluteRoot = path.resolve(this.targetRoot);

        // Get target directory (from manifest entry if available)
        let targetDirPath = this.opts.targetDir;
        if (this.opts.manifest) {
            const entries = await this.opts.manifest.readAll();
            const entry = entries[alias];
            if (entry?.meta?.targetDir) {
                targetDirPath = path.normalize(entry.meta.targetDir as string);
            }
        }

        const targetDir = path.resolve(absoluteRoot, targetDirPath);
        let actualFileName = alias;
        let targetPath = path.resolve(targetDir, alias);
        await assertSafeTargetPath(absoluteRoot, targetPath);

        if (!await this.pathExistsNoFollow(targetPath)) {
            const found = await this.findWithCommonSuffix(targetDir, alias);
            if (found) {
                actualFileName = path.basename(found);
                targetPath = found;
            }
        }

        const removed = await this.doUnlink(targetPath);
        if (removed) {
            console.log(chalk.green(`Removed "${alias}" from project.`));
        } else {
            console.log(chalk.yellow(`Entry "${alias}" not found in project.`));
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

                    const applyLinkResult = await this.doLink(resolved.path, targetPath);
                    if (applyLinkResult === 'conflict') {
                        linked.push({ sourceName: resolved.name, targetName, linked: false, targetPath });
                        continue;
                    }
                    console.log(chalk.green(`Linked "${resolved.name}" to project as "${targetName}".`));
                    result = { sourceName: resolved.name, targetName, linked: true, targetPath };
                } else {
                    // Fall back to add() with manifest entry data
                    result = await this.add(entry.sourceName, {
                        alias: alias !== entry.sourceName ? alias : undefined,
                        targetDir: entry.meta?.targetDir as string | undefined,
                        repoUrl: entry.meta?.repoUrl as string | undefined,
                    });
                }
                linked.push(result);
            } catch (e) {
                console.log(chalk.yellow(`Skipped "${alias}": ${(e as Error).message}`));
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
     * Remove all stowed symlinks.
     * If manifest is present, uses manifest entries. Otherwise uses source.list().
     */
    async unstow(): Promise<void> {
        const absoluteRoot = path.resolve(this.targetRoot);
        if (this.opts.manifest) {
            const entries = await this.opts.manifest.readAll();
            for (const alias of Object.keys(entries)) {
                await this.remove(alias);
            }
        } else if (this.opts.source.list) {
            const names = await this.opts.source.list({});
            for (const name of names) {
                const targetDirAbsolute = path.resolve(absoluteRoot, this.opts.targetDir);
                const targetPath = path.resolve(targetDirAbsolute, name);
                await assertSafeTargetPath(absoluteRoot, targetPath);
                await this.doUnlink(targetPath);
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
            const targetDirAbsolute = path.join(absoluteRoot, targetDirPath);
            let targetPath = path.join(targetDirAbsolute, alias);

            let lstats = await fs.lstat(targetPath).catch(() => null);
            if (!lstats) {
                // The manifest alias may lack a suffix the adapter appends at
                // link time (e.g. the string-shorthand config format for a
                // suffix-appending adapter) — check suffixed variants before
                // concluding the entry is actually missing.
                const found = await this.findWithCommonSuffix(targetDirAbsolute, alias);
                if (found) {
                    targetPath = found;
                    lstats = await fs.lstat(targetPath).catch(() => null);
                }
            }
            if (!lstats) {
                toCreate.push(alias);
                continue;
            }
            if (!lstats.isSymbolicLink()) {
                toUpdate.push(alias); // conflict
                continue;
            }
            // Check if pointing to the expected source
            try {
                let expectedSource: string;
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
                // readlink() returns the link's literal target, which may be
                // relative (linkany prefers relative symlinks) — resolve it
                // against the link's own directory before comparing. Then
                // realpath both sides so a path alias (e.g. macOS's /var ->
                // /private/var) can't produce a false "stale" mismatch
                // between two strings that name the same file.
                const currentTargetRaw = await fs.readlink(targetPath);
                const currentTargetAbs = path.isAbsolute(currentTargetRaw)
                    ? currentTargetRaw
                    : path.resolve(path.dirname(targetPath), currentTargetRaw);
                const [currentReal, expectedReal] = await Promise.all([
                    fs.realpath(currentTargetAbs),
                    fs.realpath(expectedSource)
                ]);
                if (currentReal !== expectedReal) {
                    toUpdate.push(alias);
                }
            } catch {
                toUpdate.push(alias);
            }
        }

        return { toCreate, toUpdate, toDelete };
    }

    /**
     * Return symlink status for each manifest entry.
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
            const targetDirAbsolute = path.join(absoluteRoot, targetDirPath);
            let targetPath = path.join(targetDirAbsolute, alias);

            let lstats = await fs.lstat(targetPath).catch(() => null);
            if (!lstats) {
                const found = await this.findWithCommonSuffix(targetDirAbsolute, alias);
                if (found) {
                    targetPath = found;
                    lstats = await fs.lstat(targetPath).catch(() => null);
                }
            }
            let status: 'linked' | 'missing' | 'conflict';
            if (!lstats) {
                status = 'missing';
            } else if (lstats.isSymbolicLink()) {
                status = 'linked';
            } else {
                status = 'conflict';
            }

            statusEntries.push({
                alias,
                sourceName: entry.sourceName,
                targetPath,
                status,
            });
        }

        return { entries: statusEntries };
    }

    /**
     * Import a file into the source and replace it with a symlink.
     * Pure filesystem operation — no git logic.
     * Requires source to implement destinationPath().
     */
    async import(targetFilePath: string, name: string, options: ManagerImportOptions = {}): Promise<LinkResult> {
        const { force = false, alias, repoUrl } = options;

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
        if (hadExistingSource) {
            if (!force) {
                throw new Error(`"${name}" already exists at ${sourcePath}. Use force: true to overwrite.`);
            }
            sourceBackupPath = `${sourcePath}.ais-backup-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
            await fs.copy(sourcePath, sourceBackupPath);
            await fs.remove(sourcePath);
        }

        // Ensure destination directory exists
        await fs.ensureDir(path.dirname(sourcePath));

        // Copy to source location
        await fs.copy(targetFilePath, sourcePath);
        console.log(chalk.green(`Copied "${name}" to source.`));

        // Remove original and replace with symlink — roll back both targetFilePath and sourcePath on failure
        await fs.remove(targetFilePath);
        try {
            await this.doLink(sourcePath, targetFilePath);
            console.log(chalk.green(`Linked "${name}" back to "${targetFilePath}".`));

            const targetName = alias || path.basename(targetFilePath);

            // Write to manifest if one is provided
            if (this.opts.manifest) {
                const manifestEntry: ManifestEntry = {
                    sourceName: name,
                    meta: { alias, repoUrl },
                };
                await this.opts.manifest.write(targetName, manifestEntry);
            }

            if (sourceBackupPath) {
                await fs.remove(sourceBackupPath).catch(() => {});
            }

            return { sourceName: name, targetName, linked: true, targetPath: targetFilePath };
        } catch (err) {
            // Roll back: remove partial symlink if created and restore user file from sourcePath
            const cur = await this.lstatIfExists(targetFilePath);
            if (cur?.isSymbolicLink()) {
                await fs.remove(targetFilePath).catch(() => {});
            }
            if (!await this.pathExistsNoFollow(targetFilePath) && await fs.pathExists(sourcePath)) {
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
     * Create source → target symlink via linkany in-memory mode (atomic operation).
     * Returns 'linked' (created/updated) | 'noop' (already correct) | 'conflict' (real file in the way).
     */
    private async doLink(source: string, target: string): Promise<'linked' | 'noop' | 'conflict'> {
        const st = await this.lstatIfExists(target);
        let removedPreviousTarget: string | null = null;
        if (st) {
            if (!st.isSymbolicLink()) return 'conflict';
            const currentRaw = await fs.readlink(target);
            const currentResolved = path.isAbsolute(currentRaw)
                ? path.resolve(currentRaw)
                : path.resolve(path.dirname(target), currentRaw);
            if (currentResolved === path.resolve(source)) {
                return 'noop';
            }
            // linkany rejects migrating an existing symlink; remove first via linkany
            // and remember previous target so we can restore it on failure.
            removedPreviousTarget = currentRaw;
            await this.unlinkSymlinkWithLinkany(target);
        }
        try {
            const { result } = await linkanyAdd(
                { version: 1 as const, installs: [] },
                { source, target, atomic: true }
            );
            if (!result.ok) throw new Error(result.errors.join('; ') || 'Failed to link');
            const actuallyLinked = result.changes.some(c => c.action === 'symlink' || c.action === 'move');
            return actuallyLinked ? 'linked' : 'noop';
        } catch (err) {
            if (removedPreviousTarget !== null) {
                await this.restoreSymlinkState(target, removedPreviousTarget);
            }
            throw err;
        }
    }

    private async restoreSymlinkState(target: string, previousTarget: string | null): Promise<void> {
        const cur = await this.lstatIfExists(target);
        if (cur?.isSymbolicLink()) {
            await fs.remove(target).catch(() => {});
        }
        if (previousTarget !== null && !(await this.lstatIfExists(target))) {
            await fs.symlink(previousTarget, target).catch(() => {});
        }
    }

    /**
     * Safely remove target symlink (only symlinks, never real files).
     * Returns true if removed.
     */
    private async doUnlink(target: string): Promise<boolean> {
        const st = await this.lstatIfExists(target);
        if (!st || !st.isSymbolicLink()) return false;
        return this.unlinkSymlinkWithLinkany(target);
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
