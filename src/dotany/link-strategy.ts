import crypto from 'crypto';
import fs from 'fs-extra';
import os from 'os';
import path from 'path';
import { add as linkanyAdd } from 'linkany';
import type { EffectiveLinkMode, LinkMode, LinkPrimitives, ManagedLinkMeta } from './types.js';

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const SYMLINK_FALLBACK_CODES = new Set(['EPERM', 'EACCES', 'ENOTSUP', 'ENOSYS', 'EROFS']);
const HARDLINK_FALLBACK_CODES = new Set(['EXDEV', 'EPERM', 'EACCES', 'ENOTSUP', 'ENOSYS', 'EROFS', 'EMLINK']);

export function isValidLinkMode(value: unknown): value is LinkMode {
    return value === 'auto' || value === 'symlink' || value === 'junction' || value === 'hardlink' || value === 'copy';
}

export function isEffectiveLinkMode(value: unknown): value is EffectiveLinkMode {
    return value === 'symlink' || value === 'junction' || value === 'hardlink' || value === 'copy';
}

/**
 * Returns true if an existing target materialized with effectiveMode satisfies requestedMode
 * without needing re-materialization (mirrors doLink's idempotent no-op rules).
 */
export function isEffectiveModeCompatible(
    requestedMode: LinkMode,
    effectiveMode?: EffectiveLinkMode
): boolean {
    if (!effectiveMode) return false;
    if (requestedMode === 'auto') return true;
    if (requestedMode === 'symlink') return effectiveMode === 'symlink';
    if (requestedMode === 'junction') return effectiveMode === 'junction' || effectiveMode === 'symlink';
    return requestedMode === effectiveMode;
}

function getErrorCode(err: unknown): string | undefined {
    if (err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string') {
        return (err as { code: string }).code;
    }
    return undefined;
}

function getErrorMessage(err: unknown): string {
    if (err instanceof Error) return err.message;
    return String(err ?? '');
}

/**
 * Returns true if the error indicates symlink/junction creation is unsupported or
 * unprivileged in the current environment and safe to fall back in 'auto' mode.
 */
export function isSymlinkFallbackError(err: unknown): boolean {
    const code = getErrorCode(err);
    if (code && SYMLINK_FALLBACK_CODES.has(code)) return true;
    const msg = getErrorMessage(err);
    return /\b(EPERM|EACCES|ENOTSUP|ENOSYS|EROFS)\b/i.test(msg)
        || /operation not permitted/i.test(msg)
        || /required privilege/i.test(msg);
}

/**
 * Returns true if the error indicates hardlink creation cannot proceed
 * (e.g. cross-device EXDEV or permission/filesystem restriction).
 */
export function isHardlinkFallbackError(err: unknown): boolean {
    const code = getErrorCode(err);
    if (code && HARDLINK_FALLBACK_CODES.has(code)) return true;
    const msg = getErrorMessage(err);
    return /\b(EXDEV|EPERM|EACCES|ENOTSUP|ENOSYS|EROFS|EMLINK)\b/i.test(msg)
        || /cross-device/i.test(msg)
        || /operation not permitted/i.test(msg);
}

function compareCodeUnits(a: string, b: string): number {
    return a < b ? -1 : a > b ? 1 : 0;
}

function streamFileIntoHash(filePath: string, hash: crypto.Hash): Promise<number> {
    return new Promise((resolve, reject) => {
        let totalBytes = 0;
        const stream = fs.createReadStream(filePath);
        stream.on('data', (chunk: string | Buffer) => {
            totalBytes += Buffer.byteLength(chunk);
            hash.update(chunk);
        });
        stream.on('error', (err: Error) => {
            reject(new Error(`Failed to read file "${filePath}" while computing content hash: ${err.message}`));
        });
        stream.on('end', () => resolve(totalBytes));
    });
}

/**
 * Compute a deterministic canonical SHA-256 hex digest of a file or directory tree.
 * Directory entries are sorted by UTF-16 code units and hashed with their relative POSIX paths,
 * entry kinds, and streamed file contents so the digest is independent of mtime, inode, and OS listing order.
 */
export async function computeContentHash(targetPath: string): Promise<string> {
    const hash = crypto.createHash('sha256');
    const lst = await fs.lstat(targetPath);
    const st = lst.isSymbolicLink()
        ? await fs.stat(targetPath).catch(() => null)
        : lst;

    if (!st) {
        // Broken symlink: hash link text directly
        hash.update('link\0');
        hash.update(await fs.readlink(targetPath));
        return hash.digest('hex');
    }

    if (st.isFile()) {
        hash.update('file\0');
        await streamFileIntoHash(targetPath, hash);
        return hash.digest('hex');
    }

    if (st.isDirectory()) {
        const realDir = await fs.realpath(targetPath).catch(() => path.resolve(targetPath));
        hash.update('dir\0');
        await hashDirectoryRecursive(targetPath, '', hash, new Set([realDir]));
        return hash.digest('hex');
    }

    throw new Error(`Unsupported filesystem entry type at "${targetPath}"`);
}

async function hashDirectoryRecursive(
    currentAbs: string,
    currentRelPosix: string,
    hash: crypto.Hash,
    visitedDirs: Set<string>
): Promise<void> {
    const names = (await fs.readdir(currentAbs)).sort(compareCodeUnits);
    for (const name of names) {
        const entryAbs = path.join(currentAbs, name);
        const entryRel = currentRelPosix ? `${currentRelPosix}/${name}` : name;
        const lst = await fs.lstat(entryAbs);
        // Dereference symlinks to match defaultCopy({ dereference: true }) semantics;
        // fall back to link text only for broken symlinks or symlink directory cycles.
        const st = lst.isSymbolicLink()
            ? await fs.stat(entryAbs).catch(() => null)
            : lst;
        hash.update(`entry\0${entryRel}\0`);
        if (!st) {
            hash.update('L\0');
            hash.update(await fs.readlink(entryAbs));
            hash.update('\0');
        } else if (st.isDirectory()) {
            const realDir = await fs.realpath(entryAbs).catch(() => path.resolve(entryAbs));
            if (visitedDirs.has(realDir)) {
                hash.update('L\0');
                hash.update(lst.isSymbolicLink() ? await fs.readlink(entryAbs) : realDir);
                hash.update('\0');
            } else {
                const nextVisited = new Set(visitedDirs);
                nextVisited.add(realDir);
                hash.update('D\0');
                await hashDirectoryRecursive(entryAbs, entryRel, hash, nextVisited);
            }
        } else if (st.isFile()) {
            hash.update(`F\0${st.size}\0`);
            await streamFileIntoHash(entryAbs, hash);
            hash.update('\0');
        } else {
            hash.update('O\0');
        }
    }
}

async function defaultSymlink(source: string, target: string, _isDir: boolean): Promise<void> {
    const { result } = await linkanyAdd(
        { version: 1 as const, installs: [] },
        { source, target, atomic: true }
    );
    if (!result.ok) {
        throw new Error(result.errors.join('; ') || 'Failed to create symlink');
    }
}

async function defaultJunction(source: string, target: string): Promise<void> {
    await fs.symlink(path.resolve(source), target, 'junction');
}

async function defaultHardlink(source: string, target: string): Promise<void> {
    await fs.link(source, target);
}

export async function defaultCopy(source: string, target: string, _isDir: boolean): Promise<void> {
    const existedBefore = await fs.pathExists(target);
    try {
        await fs.copy(source, target, { overwrite: false, errorOnExist: true, dereference: true });
    } catch (err) {
        const code = getErrorCode(err);
        const msg = getErrorMessage(err);
        const isExistErr = code === 'EEXIST' || /already exists/i.test(msg);
        if (!existedBefore && !isExistErr) {
            await fs.remove(target).catch(() => {});
        }
        throw err;
    }
}

export interface MaterializeResult {
    effectiveMode: EffectiveLinkMode;
    contentHash?: string;
}

/**
 * Materialize source -> target using the requested LinkMode and deterministic fallback chain:
 * - Explicit modes ('symlink', 'junction', 'hardlink', 'copy') use that mode directly
 *   (validating directory vs file compatibility for 'junction' and 'hardlink').
 * - 'auto' mode:
 *   - Directory: symlink -> (on win32: junction) -> recursive copy
 *   - File: symlink -> copy
 *   (Hardlinks share inodes with the source repo and are therefore opt-in only via explicit 'hardlink'.)
 */
export async function createLinkWithFallback(
    source: string,
    target: string,
    mode: LinkMode = 'auto',
    primitives?: LinkPrimitives
): Promise<MaterializeResult> {
    const srcStat = await fs.stat(source);
    const isDir = srcStat.isDirectory();
    const platform = primitives?.platform ?? process.platform;

    const doSymlink = primitives?.symlink ?? defaultSymlink;
    const doJunction = primitives?.junction ?? defaultJunction;
    const doHardlink = primitives?.hardlink ?? defaultHardlink;
    const doCopy = primitives?.copy ?? defaultCopy;

    if (mode === 'symlink') {
        await doSymlink(source, target, isDir);
        return { effectiveMode: 'symlink' };
    }

    if (mode === 'junction') {
        if (!isDir) {
            throw new Error(`Link mode "junction" is only supported for directories, not file "${source}".`);
        }
        await doJunction(source, target);
        return { effectiveMode: 'junction' };
    }

    if (mode === 'hardlink') {
        if (isDir) {
            throw new Error(`Link mode "hardlink" is only supported for files, not directory "${source}".`);
        }
        await doHardlink(source, target);
        // Hardlinks share inode with source; tracked by (dev, ino) identity rather than snapshot contentHash.
        return { effectiveMode: 'hardlink' };
    }

    if (mode === 'copy') {
        await doCopy(source, target, isDir);
        const contentHash = await computeContentHash(target);
        return { effectiveMode: 'copy', contentHash };
    }

    // 'auto' mode fallback chain
    if (isDir) {
        try {
            await doSymlink(source, target, true);
            return { effectiveMode: 'symlink' };
        } catch (err) {
            if (!isSymlinkFallbackError(err)) throw err;
        }

        if (platform === 'win32') {
            try {
                await doJunction(source, target);
                return { effectiveMode: 'junction' };
            } catch (jErr) {
                if (!isSymlinkFallbackError(jErr)) throw jErr;
            }
        }

        await doCopy(source, target, true);
        const contentHash = await computeContentHash(target);
        return { effectiveMode: 'copy', contentHash };
    }

    // File target in 'auto' mode: symlink -> copy
    try {
        await doSymlink(source, target, false);
        return { effectiveMode: 'symlink' };
    } catch (err) {
        if (!isSymlinkFallbackError(err)) throw err;
    }

    await doCopy(source, target, false);
    const contentHash = await computeContentHash(target);
    return { effectiveMode: 'copy', contentHash };
}

/**
 * Resolve the default out-of-tree state file path for a targetRoot:
 *   ~/.ais/state/<sha256(realpath(targetRoot)).slice(0, 16)>.json
 * Respects DOTANY_STATE_DIR / AIS_STATE_DIR env overrides (useful for tests/sandboxes).
 */
export function getDefaultStateFilePath(targetRoot: string): string {
    const stateDir = process.env.DOTANY_STATE_DIR
        || process.env.AIS_STATE_DIR
        || path.join(os.homedir(), '.ais', 'state');
    let canonicalRoot = path.resolve(targetRoot);
    try {
        canonicalRoot = fs.realpathSync(canonicalRoot);
    } catch {
        // targetRoot may not exist yet; fall back to path.resolve
    }
    const digest = crypto.createHash('sha256').update(canonicalRoot).digest('hex').slice(0, 16);
    return path.join(stateDir, `${digest}.json`);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Sidecar persistence store for non-symlink ('copy' and 'hardlink') managed target metadata.
 * - Stored outside the project tree by default (~/.ais/state/<project-hash>.json) to avoid polluting git status.
 * - Writes atomically (temp file in same directory + rename).
 * - Automatically migrates and removes legacy <targetRoot>/.dotany-state.json if present.
 * - Never created on disk when only symlinks/junctions are used.
 * - Automatically removed from disk when the last non-symlink managed entry is deleted.
 */
export class ManagedLinkStateStore {
    constructor(
        private readonly filePath: string,
        private readonly legacyFilePath?: string
    ) {}

    private async readJsonFile(targetFile: string): Promise<Record<string, ManagedLinkMeta> | null> {
        if (!(await fs.pathExists(targetFile))) {
            return null;
        }
        let raw: unknown;
        try {
            raw = await fs.readJson(targetFile);
        } catch {
            return {};
        }
        if (!isPlainObject(raw)) {
            return {};
        }
        const result: Record<string, ManagedLinkMeta> = {};
        for (const [k, v] of Object.entries(raw)) {
            if (UNSAFE_KEYS.has(k) || !isPlainObject(v)) continue;
            if (isEffectiveLinkMode(v.effectiveMode) && typeof v.sourcePath === 'string') {
                result[k] = {
                    effectiveMode: v.effectiveMode,
                    sourcePath: v.sourcePath,
                    ...(typeof v.contentHash === 'string' ? { contentHash: v.contentHash } : {}),
                    ...(typeof v.dev === 'number' && Number.isFinite(v.dev) ? { dev: v.dev } : {}),
                    ...(typeof v.ino === 'number' && Number.isFinite(v.ino) ? { ino: v.ino } : {}),
                };
            }
        }
        return result;
    }

    private async writeAtomic(data: Record<string, ManagedLinkMeta>): Promise<void> {
        const dir = path.dirname(this.filePath);
        await fs.ensureDir(dir);
        const tmpPath = path.join(
            dir,
            `.${path.basename(this.filePath)}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
        );
        try {
            await fs.writeJson(tmpPath, data, { spaces: 2 });
            await fs.rename(tmpPath, this.filePath);
        } catch (err) {
            await fs.remove(tmpPath).catch(() => {});
            throw err;
        }
    }

    async readAll(): Promise<Record<string, ManagedLinkMeta>> {
        const current = await this.readJsonFile(this.filePath);
        if (this.legacyFilePath && this.legacyFilePath !== this.filePath) {
            const legacy = await this.readJsonFile(this.legacyFilePath);
            if (legacy !== null) {
                const merged: Record<string, ManagedLinkMeta> = { ...legacy, ...(current ?? {}) };
                if (Object.keys(merged).length > 0) {
                    await this.writeAtomic(merged);
                }
                await fs.remove(this.legacyFilePath).catch(() => {});
                return merged;
            }
        }
        return current ?? {};
    }

    async get(key: string): Promise<ManagedLinkMeta | null> {
        if (UNSAFE_KEYS.has(key)) return null;
        const all = await this.readAll();
        return Object.prototype.hasOwnProperty.call(all, key) ? all[key] : null;
    }

    async set(key: string, meta: ManagedLinkMeta): Promise<void> {
        if (UNSAFE_KEYS.has(key)) {
            throw new Error(`Invalid managed state key: "${key}"`);
        }
        const all = await this.readAll();
        all[key] = meta;
        await this.writeAtomic(all);
    }

    async delete(key: string): Promise<void> {
        if (UNSAFE_KEYS.has(key)) return;
        const hasCurrent = await fs.pathExists(this.filePath);
        const hasLegacy = Boolean(this.legacyFilePath && await fs.pathExists(this.legacyFilePath));
        if (!hasCurrent && !hasLegacy) return;
        const all = await this.readAll();
        if (!Object.prototype.hasOwnProperty.call(all, key)) return;
        delete all[key];
        if (Object.keys(all).length === 0) {
            await fs.remove(this.filePath).catch(() => {});
        } else {
            await this.writeAtomic(all);
        }
    }
}
