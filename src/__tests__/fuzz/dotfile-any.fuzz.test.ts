import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';
import { dotfile, DotfileManager, FileSystemSource, JsonManifest } from '../../dotany/index.js';
import { assertSafeTargetPath } from '../../dotany/manager.js';
import type { ManifestStore, ManifestEntry } from '../../dotany/types.js';

class FaultInjectingManifest implements ManifestStore {
    public failNextWrite = false;
    constructor(private inner: ManifestStore) {}

    async readAll(): Promise<Record<string, ManifestEntry>> {
        return this.inner.readAll();
    }

    async write(key: string, value: ManifestEntry): Promise<void> {
        if (this.failNextWrite) {
            this.failNextWrite = false;
            throw new Error('Injected dotfile manifest write failure');
        }
        return this.inner.write(key, value);
    }

    async delete(key: string): Promise<void> {
        return this.inner.delete(key);
    }
}

type FsEntrySnap = { kind: 'file'; content: string } | { kind: 'symlink'; target: string };

async function snapshotTree(root: string): Promise<Record<string, FsEntrySnap>> {
    const out: Record<string, FsEntrySnap> = {};
    async function walk(dir: string) {
        if (!(await fs.pathExists(dir))) return;
        const items = await fs.readdir(dir);
        for (const item of items) {
            const full = path.join(dir, item);
            const rel = path.relative(root, full);
            const st = await fs.lstat(full);
            if (st.isSymbolicLink()) {
                out[rel] = { kind: 'symlink', target: await fs.readlink(full) };
            } else if (st.isDirectory()) {
                await walk(full);
            } else if (st.isFile()) {
                out[rel] = { kind: 'file', content: await fs.readFile(full, 'utf8') };
            }
        }
    }
    await walk(root);
    return out;
}

describe('Fuzz: dotfile / any mode (DotfileManager, FileSystemSource, DotfileComposer)', () => {
    let baseTmp: string;

    beforeEach(async () => {
        baseTmp = await fs.mkdtemp(path.join(os.tmpdir(), 'ais-fuzz-dotany-'));
    });

    afterEach(async () => {
        await fs.remove(baseTmp);
    });

    it('rejects .. traversal, absolute escapes, and null bytes in target paths and FileSystemSource', async () => {
        const runDir = await fs.mkdtemp(path.join(baseTmp, 'guard-'));
        const rootDir = path.join(runDir, 'home');
        const sourceDir = path.join(runDir, 'dotfiles');
        await fs.ensureDir(rootDir);
        await fs.ensureDir(sourceDir);
        await fs.writeFile(path.join(sourceDir, '.zshrc'), 'export FOO=1', 'utf8');

        const source = new FileSystemSource(sourceDir);
        const manager = dotfile.create({
            name: 'shell',
            source,
            targetRoot: rootDir,
            targetDir: '.',
        });

        await fc.assert(
            fc.asyncProperty(
                fc.oneof(
                    fc.constant('../escape'),
                    fc.constant('../../etc/passwd'),
                    fc.constant('a/b/../../../outside'),
                    fc.constant('/etc/passwd'),
                    fc.constant('/tmp/ais-abs-escape'),
                    fc.constant('foo\0bar'),
                    fc.string({ minLength: 1, maxLength: 10 })
                        .filter(s => /^[a-zA-Z0-9_-]+$/.test(s))
                        .map(s => `../../${s}`)
                ),
                async (badPath) => {
                    // assertSafeTargetPath rejects directly
                    await expect(
                        assertSafeTargetPath(rootDir, path.resolve(rootDir, badPath))
                    ).rejects.toThrow();

                    // DotfileManager.add rejects via targetDir or alias
                    await expect(
                        manager.add('.zshrc', { targetDir: badPath })
                    ).rejects.toThrow();
                    await expect(
                        manager.add('.zshrc', { alias: badPath })
                    ).rejects.toThrow();

                    // FileSystemSource rejects escaping source names
                    await expect(source.resolve(badPath)).rejects.toThrow();
                    await expect(source.destinationPath(badPath)).rejects.toThrow();
                }
            ),
            { numRuns: 100 }
        );
    });

    it('blocks symlinked parent directory escapes out of targetRoot', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.string({ minLength: 1, maxLength: 10 }).filter(s => /^[a-zA-Z0-9_-]+$/.test(s)),
                async (fileName) => {
                    const runDir = await fs.mkdtemp(path.join(baseTmp, 'sympar-'));
                    const rootDir = path.join(runDir, 'home');
                    const outsideDir = path.join(runDir, 'outside');
                    const sourceDir = path.join(runDir, 'dotfiles');
                    await fs.ensureDir(rootDir);
                    await fs.ensureDir(outsideDir);
                    await fs.ensureDir(sourceDir);
                    await fs.writeFile(path.join(sourceDir, fileName), 'dotfile-data', 'utf8');

                    // Create a symlinked parent directory inside rootDir pointing to outsideDir
                    await fs.symlink(outsideDir, path.join(rootDir, '.config'));

                    const manager = dotfile.create({
                        name: 'escape-test',
                        source: new FileSystemSource(sourceDir),
                        targetRoot: rootDir,
                        targetDir: '.config/app',
                    });

                    await expect(manager.add(fileName)).rejects.toThrow(/symlinked parent directory/);

                    // Verify outsideDir was never touched
                    expect(await fs.readdir(outsideDir)).toEqual([]);
                }
            ),
            { numRuns: 40 }
        );
    });

    it('handles arbitrary nested relative targetDirs, trailing slashes, Unicode names, and overlapping DotfileComposer targets', async () => {
        const unicodeNames = ['配置-中文.toml', '🚀-rc', 'e\u0301-conf', '.my-dotfile'];
        const trailingDirs = ['.config/app/', '.config/app///', './nested/sub/', 'deep//dir/'];

        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom(...unicodeNames),
                fc.constantFrom(...trailingDirs),
                fc.string({ minLength: 1, maxLength: 30 }),
                fc.string({ minLength: 1, maxLength: 30 }),
                async (fileName, targetDir, contentA, contentB) => {
                    const runDir = await fs.mkdtemp(path.join(baseTmp, 'uni-'));
                    const rootDir = path.join(runDir, 'home');
                    const srcA = path.join(runDir, 'srcA');
                    const srcB = path.join(runDir, 'srcB');
                    const manA = path.join(runDir, 'manA.json');
                    const manB = path.join(runDir, 'manB.json');
                    await fs.ensureDir(rootDir);
                    await fs.ensureDir(srcA);
                    await fs.ensureDir(srcB);
                    await fs.writeFile(path.join(srcA, fileName), contentA, 'utf8');
                    await fs.writeFile(path.join(srcB, fileName), contentB, 'utf8');

                    const mgrA = dotfile.create({
                        name: 'layerA',
                        source: new FileSystemSource(srcA),
                        manifest: new JsonManifest(manA),
                        targetRoot: rootDir,
                        targetDir,
                    });
                    const mgrB = dotfile.create({
                        name: 'layerB',
                        source: new FileSystemSource(srcB),
                        manifest: new JsonManifest(manB),
                        targetRoot: rootDir,
                        targetDir,
                    });

                    // Register overlapping entry in both manifests
                    await mgrA.add(fileName);
                    await mgrB.add(fileName);

                    // Compose [A, B]: later manager (B) wins deterministically
                    const composer = dotfile.compose([mgrA, mgrB]);
                    await composer.apply();
                    const expectedTarget = path.resolve(rootDir, path.normalize(targetDir), fileName);
                    expect((await fs.lstat(expectedTarget)).isSymbolicLink()).toBe(true);
                    expect(await fs.readFile(expectedTarget, 'utf8')).toBe(contentB);

                    // Idempotency of repeated composer.apply()
                    const snap1 = await snapshotTree(rootDir);
                    await composer.apply();
                    expect(await snapshotTree(rootDir)).toEqual(snap1);
                }
            ),
            { numRuns: 50 }
        );
    });

    it('stateful model-based fuzzing of dotfile/any sync, import backup/rollback, conflicts, and unstow', async () => {
        const SLOTS = ['.zshrc', '.gitconfig', 'init.lua', 'starship.toml'];
        const TARGET_DIRS = ['.', '.config/app', '.local/dotfiles'];
        const SOURCES = ['dot-a', 'dot-b'];

        type Op =
            | { type: 'createUserFile'; slot: string; content: string }
            | { type: 'createBrokenLink'; slot: string }
            | { type: 'add'; slot: string; src: string; targetDir: string; failManifest: boolean }
            | { type: 'importForceFail'; slot: string; src: string }
            | { type: 'apply' }
            | { type: 'remove'; slot: string }
            | { type: 'unstow' };

        const opArb: fc.Arbitrary<Op> = fc.oneof(
            fc.record({
                type: fc.constant('createUserFile' as const),
                slot: fc.constantFrom(...SLOTS),
                content: fc.string({ minLength: 1, maxLength: 30 }),
            }),
            fc.record({
                type: fc.constant('createBrokenLink' as const),
                slot: fc.constantFrom(...SLOTS),
            }),
            fc.record({
                type: fc.constant('add' as const),
                slot: fc.constantFrom(...SLOTS),
                src: fc.constantFrom(...SOURCES),
                targetDir: fc.constantFrom(...TARGET_DIRS),
                failManifest: fc.boolean(),
            }),
            fc.record({
                type: fc.constant('importForceFail' as const),
                slot: fc.constantFrom(...SLOTS),
                src: fc.constantFrom(...SOURCES),
            }),
            fc.record({ type: fc.constant('apply' as const) }),
            fc.record({
                type: fc.constant('remove' as const),
                slot: fc.constantFrom(...SLOTS),
            }),
            fc.record({ type: fc.constant('unstow' as const) })
        );

        await fc.assert(
            fc.asyncProperty(fc.array(opArb, { minLength: 3, maxLength: 18 }), async (ops) => {
                const runDir = await fs.mkdtemp(path.join(baseTmp, 'state-'));
                const rootDir = path.join(runDir, 'home');
                const sourceDir = path.join(runDir, 'dotfiles');
                const manifestPath = path.join(runDir, 'manifest.json');
                await fs.ensureDir(rootDir);
                await fs.ensureDir(sourceDir);

                const origSourceContent = new Map<string, string>();
                for (const s of SOURCES) {
                    const body = `orig-source-${s}`;
                    await fs.writeFile(path.join(sourceDir, s), body, 'utf8');
                    origSourceContent.set(s, body);
                }

                const faultManifest = new FaultInjectingManifest(new JsonManifest(manifestPath));
                const manager = new DotfileManager({
                    name: 'any-dotfiles',
                    source: new FileSystemSource(sourceDir),
                    manifest: faultManifest,
                    targetRoot: rootDir,
                    targetDir: '.',
                });

                // Track unmanaged real user files at rootDir/<slot>
                const userFiles = new Map<string, string>();
                const manifestModel = new Map<string, { src: string; targetDir: string }>();

                for (const op of ops) {
                    if (op.type === 'createUserFile') {
                        const p = path.join(rootDir, op.slot);
                        if (!(await fs.lstat(p).catch(() => null))) {
                            await fs.writeFile(p, op.content, 'utf8');
                            userFiles.set(op.slot, op.content);
                        }
                    } else if (op.type === 'createBrokenLink') {
                        const p = path.join(rootDir, op.slot);
                        if (!(await fs.lstat(p).catch(() => null))) {
                            await fs.symlink('/nonexistent/dotfile/target', p);
                        }
                    } else if (op.type === 'add') {
                        const preRoot = await snapshotTree(rootDir);
                        const preMan = await faultManifest.readAll();
                        const targetPath = path.resolve(rootDir, op.targetDir, op.slot);
                        const targetIsUserFile = op.targetDir === '.' && userFiles.has(op.slot);

                        if (op.failManifest) {
                            faultManifest.failNextWrite = true;
                            if (targetIsUserFile) {
                                const res = await manager.add(op.src, { alias: op.slot, targetDir: op.targetDir });
                                expect(res.linked).toBe(false);
                                faultManifest.failNextWrite = false;
                            } else {
                                await expect(
                                    manager.add(op.src, { alias: op.slot, targetDir: op.targetDir })
                                ).rejects.toThrow(/Injected/);
                                // Exact rollback of both filesystem and manifest
                                expect(await snapshotTree(rootDir)).toEqual(preRoot);
                                expect(await faultManifest.readAll()).toEqual(preMan);
                            }
                        } else {
                            const res = await manager.add(op.src, { alias: op.slot, targetDir: op.targetDir });
                            if (targetIsUserFile) {
                                expect(res.linked).toBe(false);
                            } else {
                                expect(res.linked).toBe(true);
                                expect((await fs.lstat(targetPath)).isSymbolicLink()).toBe(true);
                                manifestModel.set(op.slot, { src: op.src, targetDir: op.targetDir });
                            }
                        }
                    } else if (op.type === 'importForceFail') {
                        if (userFiles.has(op.slot)) {
                            const p = path.join(rootDir, op.slot);
                            const preSrcSnap = await snapshotTree(sourceDir);
                            faultManifest.failNextWrite = true;
                            await expect(
                                manager.import(p, op.src, { force: true, alias: op.slot })
                            ).rejects.toThrow(/Injected/);

                            // BOTH user file AND overwritten sourceDir must be restored identically with no leaked backup!
                            const st = await fs.lstat(p);
                            expect(st.isSymbolicLink()).toBe(false);
                            expect(await fs.readFile(p, 'utf8')).toBe(userFiles.get(op.slot));
                            expect(await snapshotTree(sourceDir)).toEqual(preSrcSnap);
                        }
                    } else if (op.type === 'apply') {
                        await manager.apply();
                        const snap1 = await snapshotTree(rootDir);
                        const man1 = await faultManifest.readAll();
                        // Idempotency
                        await manager.apply();
                        expect(await snapshotTree(rootDir)).toEqual(snap1);
                        expect(await faultManifest.readAll()).toEqual(man1);
                    } else if (op.type === 'remove') {
                        await manager.remove(op.slot);
                        manifestModel.delete(op.slot);
                    } else if (op.type === 'unstow') {
                        await manager.unstow();
                        manifestModel.clear();
                        expect(await faultManifest.readAll()).toEqual({});
                    }

                    // Global invariant: every unmanaged user file is preserved intact
                    for (const [slot, content] of userFiles.entries()) {
                        const p = path.join(rootDir, slot);
                        const st = await fs.lstat(p);
                        expect(st.isSymbolicLink()).toBe(false);
                        expect(await fs.readFile(p, 'utf8')).toBe(content);
                    }

                    // Global invariant: no leaked .ais-backup-* files in sourceDir
                    const srcEntries = await fs.readdir(sourceDir);
                    expect(srcEntries.some(e => e.includes('.ais-backup-'))).toBe(false);
                }
            }),
            { numRuns: 70 }
        );
    });

    it('manifest-less stow / unstow / restow mode is idempotent and preserves unmanaged user files', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.string({ minLength: 1, maxLength: 30 }),
                async (userContent) => {
                    const runDir = await fs.mkdtemp(path.join(baseTmp, 'stow-'));
                    const rootDir = path.join(runDir, 'home');
                    const sourceDir = path.join(runDir, 'dotfiles');
                    await fs.ensureDir(rootDir);
                    await fs.ensureDir(sourceDir);
                    await fs.writeFile(path.join(sourceDir, '.bashrc'), 'export A=1', 'utf8');
                    await fs.writeFile(path.join(sourceDir, '.vimrc'), 'set number', 'utf8');
                    // Pre-existing unmanaged user file colliding with .vimrc
                    await fs.writeFile(path.join(rootDir, '.vimrc'), userContent, 'utf8');

                    const manager = dotfile.create({
                        name: 'stow-mode',
                        source: new FileSystemSource(sourceDir),
                        targetRoot: rootDir,
                        targetDir: '.',
                    });

                    const stowRes = await manager.stow();
                    expect(stowRes.find(r => r.sourceName === '.bashrc')?.linked).toBe(true);
                    expect(stowRes.find(r => r.sourceName === '.vimrc')?.linked).toBe(false);
                    expect(await fs.readFile(path.join(rootDir, '.vimrc'), 'utf8')).toBe(userContent);

                    // restow preserves user file and relinks .bashrc
                    await manager.restow();
                    expect((await fs.lstat(path.join(rootDir, '.bashrc'))).isSymbolicLink()).toBe(true);
                    expect((await fs.lstat(path.join(rootDir, '.vimrc'))).isSymbolicLink()).toBe(false);
                    expect(await fs.readFile(path.join(rootDir, '.vimrc'), 'utf8')).toBe(userContent);

                    // unstow removes managed symlink only, leaving user file untouched
                    await manager.unstow();
                    expect(await fs.lstat(path.join(rootDir, '.bashrc')).catch(() => null)).toBeNull();
                    expect(await fs.readFile(path.join(rootDir, '.vimrc'), 'utf8')).toBe(userContent);
                }
            ),
            { numRuns: 40 }
        );
    });
});
