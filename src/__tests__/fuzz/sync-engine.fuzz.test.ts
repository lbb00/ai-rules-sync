import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';
import { DotfileManager } from '../../dotany/manager.js';
import { JsonManifest } from '../../dotany/manifest/json.js';
import type { SourceResolver, ManifestStore, ManifestEntry, ResolvedSource } from '../../dotany/types.js';
import { linkEntry, unlinkEntry } from '../../sync-engine.js';
import type { SyncAdapter } from '../../adapters/types.js';

class MapSourceResolver implements SourceResolver {
    constructor(private repoDir: string, private files: Map<string, string>) {}

    async resolve(name: string): Promise<ResolvedSource> {
        const p = this.files.get(name);
        if (!p || !(await fs.pathExists(p))) {
            throw new Error(`Source "${name}" not found`);
        }
        return { name, path: p };
    }

    async resolveFromManifest(entry: ManifestEntry): Promise<ResolvedSource> {
        return this.resolve(entry.sourceName);
    }

    async list(): Promise<string[]> {
        return Array.from(this.files.keys());
    }

    async destinationPath(name: string): Promise<string> {
        return path.join(this.repoDir, 'imported', name);
    }
}

class FaultInjectingManifest implements ManifestStore {
    public failNextWrite = false;
    constructor(private inner: ManifestStore) {}

    async readAll(): Promise<Record<string, ManifestEntry>> {
        return this.inner.readAll();
    }

    async write(key: string, value: ManifestEntry): Promise<void> {
        if (this.failNextWrite) {
            this.failNextWrite = false;
            throw new Error('Injected manifest write failure');
        }
        return this.inner.write(key, value);
    }

    async delete(key: string): Promise<void> {
        return this.inner.delete(key);
    }
}

type FsSnapshot = Record<string, { kind: 'file'; content: string } | { kind: 'symlink'; target: string }>;

async function snapshotDir(dir: string): Promise<FsSnapshot> {
    const snap: FsSnapshot = {};
    if (!(await fs.pathExists(dir))) return snap;
    const names = await fs.readdir(dir);
    for (const name of names) {
        const full = path.join(dir, name);
        const st = await fs.lstat(full);
        if (st.isSymbolicLink()) {
            snap[name] = { kind: 'symlink', target: await fs.readlink(full) };
        } else if (st.isFile()) {
            snap[name] = { kind: 'file', content: await fs.readFile(full, 'utf8') };
        }
    }
    return snap;
}

const SLOTS = ['alpha', 'beta', 'gamma', 'delta'];
const SOURCES = ['src-a', 'src-b', 'src-c'];

type ModelState = {
    userFiles: Map<string, string>; // slot -> exact content (unmanaged real files)
    manifest: Map<string, string>;  // slot -> sourceKey
};

type RealEnv = {
    rootDir: string;
    targetDir: string;
    repoDir: string;
    manifestFile: string;
    sources: Map<string, string>;
    faultManifest: FaultInjectingManifest;
    manager: DotfileManager;
};

async function assertAllInvariants(model: ModelState, real: RealEnv): Promise<void> {
    // 1. UserFilePreservation: every unmanaged user file exists, is NOT a symlink, and has exact content
    for (const [slot, expectedContent] of model.userFiles.entries()) {
        const p = path.join(real.targetDir, slot);
        const st = await fs.lstat(p);
        expect(st.isSymbolicLink()).toBe(false);
        expect(st.isFile()).toBe(true);
        const actual = await fs.readFile(p, 'utf8');
        expect(actual).toBe(expectedContent);
    }

    // 2. Manifest matches model
    const onDiskManifest = await real.faultManifest.readAll();
    expect(Object.keys(onDiskManifest).sort()).toEqual(Array.from(model.manifest.keys()).sort());
}

describe('Fuzz: Stateful Sync & Rollback Engine', () => {
    let baseTmp: string;

    beforeEach(async () => {
        baseTmp = await fs.mkdtemp(path.join(os.tmpdir(), 'ais-fuzz-sync-'));
    });

    afterEach(async () => {
        await fs.remove(baseTmp);
    });

    it('stateful model-based fuzzing preserves user files, rollback consistency, idempotency, and clean unstow', async () => {
        type Op =
            | { type: 'createUserFile'; slot: string; content: string }
            | { type: 'createBrokenSymlink'; slot: string }
            | { type: 'add'; slot: string; source: string; failManifest: boolean }
            | { type: 'apply' }
            | { type: 'remove'; slot: string }
            | { type: 'unstow' }
            | { type: 'importFail'; slot: string };

        const opArb: fc.Arbitrary<Op> = fc.oneof(
            fc.record({
                type: fc.constant('createUserFile' as const),
                slot: fc.constantFrom(...SLOTS),
                content: fc.string({ minLength: 1, maxLength: 40 }),
            }),
            fc.record({
                type: fc.constant('createBrokenSymlink' as const),
                slot: fc.constantFrom(...SLOTS),
            }),
            fc.record({
                type: fc.constant('add' as const),
                slot: fc.constantFrom(...SLOTS),
                source: fc.constantFrom(...SOURCES),
                failManifest: fc.boolean(),
            }),
            fc.record({ type: fc.constant('apply' as const) }),
            fc.record({
                type: fc.constant('remove' as const),
                slot: fc.constantFrom(...SLOTS),
            }),
            fc.record({ type: fc.constant('unstow' as const) }),
            fc.record({
                type: fc.constant('importFail' as const),
                slot: fc.constantFrom(...SLOTS),
            })
        );

        await fc.assert(
            fc.asyncProperty(fc.array(opArb, { minLength: 3, maxLength: 20 }), async (ops) => {
                const runDir = await fs.mkdtemp(path.join(baseTmp, 'run-'));
                const rootDir = path.join(runDir, 'project');
                const repoDir = path.join(runDir, 'repo');
                const targetDir = path.join(rootDir, '.cursor', 'rules');
                const manifestFile = path.join(rootDir, 'manifest.json');
                await fs.ensureDir(targetDir);
                await fs.ensureDir(repoDir);

                const sources = new Map<string, string>();
                for (const s of SOURCES) {
                    const p = path.join(repoDir, s);
                    await fs.writeFile(p, `content-of-${s}`, 'utf8');
                    sources.set(s, p);
                }

                const jsonManifest = new JsonManifest(manifestFile);
                const faultManifest = new FaultInjectingManifest(jsonManifest);
                const manager = new DotfileManager({
                    name: 'fuzz-rules',
                    source: new MapSourceResolver(repoDir, sources),
                    manifest: faultManifest,
                    targetRoot: rootDir,
                    targetDir: '.cursor/rules',
                });

                const env: RealEnv = { rootDir, targetDir, repoDir, manifestFile, sources, faultManifest, manager };
                const model: ModelState = { userFiles: new Map(), manifest: new Map() };

                for (const op of ops) {
                    if (op.type === 'createUserFile') {
                        const p = path.join(targetDir, op.slot);
                        const exists = await fs.lstat(p).catch(() => null);
                        if (!exists) {
                            await fs.writeFile(p, op.content, 'utf8');
                            model.userFiles.set(op.slot, op.content);
                        }
                    } else if (op.type === 'createBrokenSymlink') {
                        const p = path.join(targetDir, op.slot);
                        const exists = await fs.lstat(p).catch(() => null);
                        if (!exists) {
                            await fs.symlink('/nonexistent/dangling/target', p);
                        }
                    } else if (op.type === 'add') {
                        const preFs = await snapshotDir(targetDir);
                        const preManifest = await faultManifest.readAll();
                        if (op.failManifest) {
                            faultManifest.failNextWrite = true;
                            if (model.userFiles.has(op.slot)) {
                                // Conflict returns linked:false before manifest.write
                                const res = await manager.add(op.source, { alias: op.slot });
                                expect(res.linked).toBe(false);
                                faultManifest.failNextWrite = false;
                            } else {
                                await expect(manager.add(op.source, { alias: op.slot })).rejects.toThrow(/Injected/);
                                // RollbackConsistency: filesystem & manifest must match pre-op state exactly!
                                expect(await snapshotDir(targetDir)).toEqual(preFs);
                                expect(await faultManifest.readAll()).toEqual(preManifest);
                            }
                        } else {
                            const res = await manager.add(op.source, { alias: op.slot });
                            if (model.userFiles.has(op.slot)) {
                                expect(res.linked).toBe(false);
                            } else {
                                expect(res.linked).toBe(true);
                                model.manifest.set(op.slot, op.source);
                            }
                        }
                    } else if (op.type === 'apply') {
                        await manager.apply();
                        const snap1 = await snapshotDir(targetDir);
                        const man1 = await faultManifest.readAll();
                        // Idempotency: applying twice produces identical state
                        await manager.apply();
                        expect(await snapshotDir(targetDir)).toEqual(snap1);
                        expect(await faultManifest.readAll()).toEqual(man1);
                    } else if (op.type === 'remove') {
                        await manager.remove(op.slot);
                        model.manifest.delete(op.slot);
                        // If it wasn't a user file, no symlink should remain
                        if (!model.userFiles.has(op.slot)) {
                            const st = await fs.lstat(path.join(targetDir, op.slot)).catch(() => null);
                            expect(st).toBeNull();
                        }
                    } else if (op.type === 'unstow') {
                        const prevManaged = Array.from(model.manifest.keys());
                        await manager.unstow();
                        model.manifest.clear();
                        // NoOrphanManagedLinks: every previously managed slot without a user file is gone
                        for (const slot of prevManaged) {
                            if (!model.userFiles.has(slot)) {
                                const st = await fs.lstat(path.join(targetDir, slot)).catch(() => null);
                                expect(st).toBeNull();
                            }
                        }
                    } else if (op.type === 'importFail') {
                        if (model.userFiles.has(op.slot)) {
                            const p = path.join(targetDir, op.slot);
                            faultManifest.failNextWrite = true;
                            await expect(
                                manager.import(p, `imp-${op.slot}`, { force: true, alias: op.slot })
                            ).rejects.toThrow(/Injected/);
                            // User file MUST be rolled back intact!
                            const st = await fs.lstat(p);
                            expect(st.isSymbolicLink()).toBe(false);
                            expect(await fs.readFile(p, 'utf8')).toBe(model.userFiles.get(op.slot));
                        }
                    }

                    await assertAllInvariants(model, env);
                }
            }),
            { numRuns: 80 }
        );
    });

    it('linkEntry/unlinkEntry fuzz: replaces broken symlinks, preserves user files, and blocks path traversal / null bytes', async () => {
        const mockAdapter = {
            name: 'cursor-rules',
            tool: 'cursor',
            subtype: 'rules',
            configPath: ['cursor', 'rules'],
            defaultSourceDir: 'rules',
            targetDir: '.cursor/rules',
            mode: 'directory',
        } as unknown as SyncAdapter;

        await fc.assert(
            fc.asyncProperty(
                fc.string({ minLength: 1, maxLength: 12 }).filter(s => /^[a-zA-Z0-9_-]+$/.test(s)),
                fc.string({ minLength: 1, maxLength: 50 }),
                async (name, userContent) => {
                    const runDir = await fs.mkdtemp(path.join(baseTmp, 'se-'));
                    const projectDir = path.join(runDir, 'proj');
                    const repoDir = path.join(runDir, 'repo');
                    await fs.ensureDir(path.join(repoDir, 'rules', name));
                    await fs.writeFile(path.join(repoDir, 'rules', name, 'rule.md'), 'rule body', 'utf8');
                    await fs.ensureDir(path.join(projectDir, '.cursor', 'rules'));

                    const repo = { name: 'r', url: 'https://example.com/r.git', path: repoDir };

                    // 1. Broken/dangling symlink at target must be cleanly replaced (not throw EEXIST!)
                    const targetPath = path.join(projectDir, '.cursor', 'rules', name);
                    await fs.symlink('/nonexistent/broken/target', targetPath);
                    const res1 = await linkEntry(mockAdapter, { projectPath: projectDir, name, repo, skipIgnore: true });
                    expect(res1.linked).toBe(true);
                    expect((await fs.lstat(targetPath)).isSymbolicLink()).toBe(true);
                    expect(await fs.readlink(targetPath)).toBe(path.join(repoDir, 'rules', name));

                    // 2. Repeated linkEntry is idempotent
                    const res2 = await linkEntry(mockAdapter, { projectPath: projectDir, name, repo, skipIgnore: true });
                    expect(res2.linked).toBe(true);
                    expect(await fs.readlink(targetPath)).toBe(path.join(repoDir, 'rules', name));

                    // 3. unlinkEntry removes managed symlink
                    await unlinkEntry(mockAdapter, projectDir, name, false);
                    expect(await fs.lstat(targetPath).catch(() => null)).toBeNull();

                    // 4. Pre-existing real user file is NEVER overwritten by linkEntry or deleted by unlinkEntry
                    await fs.writeFile(targetPath, userContent, 'utf8');
                    const res3 = await linkEntry(mockAdapter, { projectPath: projectDir, name, repo, skipIgnore: true });
                    expect(res3.linked).toBe(false);
                    expect(await fs.readFile(targetPath, 'utf8')).toBe(userContent);

                    await unlinkEntry(mockAdapter, projectDir, name, false);
                    expect((await fs.lstat(targetPath)).isSymbolicLink()).toBe(false);
                    expect(await fs.readFile(targetPath, 'utf8')).toBe(userContent);
                }
            ),
            { numRuns: 50 }
        );
    });

    it('rejects path traversal (..) and null bytes in targetDir / alias', async () => {
        const mockAdapter = {
            name: 'cursor-rules',
            tool: 'cursor',
            subtype: 'rules',
            configPath: ['cursor', 'rules'],
            defaultSourceDir: 'rules',
            targetDir: '.cursor/rules',
            mode: 'directory',
        } as unknown as SyncAdapter;

        const runDir = await fs.mkdtemp(path.join(baseTmp, 'trav-'));
        const projectDir = path.join(runDir, 'proj');
        const repoDir = path.join(runDir, 'repo');
        await fs.ensureDir(path.join(repoDir, 'rules', 'safe'));
        await fs.ensureDir(projectDir);
        const repo = { name: 'r', url: 'https://example.com/r.git', path: repoDir };

        const adversarialTargets = [
            { alias: '../../../escape' },
            { targetDir: '../../outside' },
            { alias: 'foo\0bar' },
            { targetDir: '.cursor/../../../etc' },
        ];

        for (const adv of adversarialTargets) {
            await expect(
                linkEntry(mockAdapter, { projectPath: projectDir, name: 'safe', repo, skipIgnore: true, ...adv })
            ).rejects.toThrow();
        }
    });
});
