import os from 'os';
import path from 'path';
import fs from 'fs-extra';
import { afterEach, describe, expect, it } from 'vitest';
import {
  dotfile,
  DotfileManager,
  FileSystemSource,
  JsonManifest,
  computeContentHash,
  type LinkPrimitives,
  type ManifestEntry,
  type ManifestStore,
} from '../dotany/index.js';

function makeErrno(code: string, message: string): NodeJS.ErrnoException {
  const err = new Error(`${code}: ${message}`) as NodeJS.ErrnoException;
  err.code = code;
  return err;
}

class FaultManifest implements ManifestStore {
  failNextWrite = false;
  constructor(private inner: ManifestStore) {}
  readAll() { return this.inner.readAll(); }
  async write(key: string, value: ManifestEntry) {
    if (this.failNextWrite) {
      this.failNextWrite = false;
      throw new Error('Injected manifest write failure');
    }
    return this.inner.write(key, value);
  }
  delete(key: string) { return this.inner.delete(key); }
}

const tempDirs: string[] = [];
async function makeTempDir(prefix: string): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const d = tempDirs.pop()!;
    await fs.remove(d).catch(() => {});
  }
});

describe('dotany cross-platform link fallback (symlink / junction / hardlink / copy)', () => {
  it('supports explicit symlink, hardlink, and copy (file & directory) modes end-to-end', async () => {
    const root = await makeTempDir('ais-dotany-modes-');
    const sourceDir = path.join(root, 'src');
    const targetRoot = path.join(root, 'proj');
    const manifestFile = path.join(root, 'manifest.json');
    await fs.ensureDir(sourceDir);
    await fs.ensureDir(targetRoot);

    await fs.writeFile(path.join(sourceDir, 'a.txt'), 'alpha-content', 'utf8');
    await fs.writeFile(path.join(sourceDir, 'b.txt'), 'beta-content', 'utf8');
    await fs.ensureDir(path.join(sourceDir, 'skill-dir', 'nested'));
    await fs.writeFile(path.join(sourceDir, 'skill-dir', 'SKILL.md'), '# Skill', 'utf8');
    await fs.writeFile(path.join(sourceDir, 'skill-dir', 'nested', 'helper.txt'), 'helper', 'utf8');

    const manager = dotfile.create({
      name: 'modes-test',
      source: new FileSystemSource(sourceDir),
      targetRoot,
      targetDir: '.rules',
      manifest: new JsonManifest(manifestFile),
    });

    // 1. Explicit symlink (creates NO .dotany-state.json)
    const symRes = await manager.add('a.txt', { linkMode: 'symlink' });
    expect(symRes.linked).toBe(true);
    expect(symRes.effectiveMode).toBe('symlink');
    expect((await fs.lstat(symRes.targetPath)).isSymbolicLink()).toBe(true);
    expect(await fs.pathExists(path.join(targetRoot, '.dotany-state.json'))).toBe(false);

    // 2. Explicit hardlink (file shares inode, records SHA-256)
    const hlRes = await manager.add('b.txt', { linkMode: 'hardlink' });
    expect(hlRes.linked).toBe(true);
    expect(hlRes.effectiveMode).toBe('hardlink');
    expect(hlRes.contentHash).toBe(await computeContentHash(path.join(sourceDir, 'b.txt')));
    const [srcStat, hlStat] = await Promise.all([
      fs.lstat(path.join(sourceDir, 'b.txt')),
      fs.lstat(hlRes.targetPath),
    ]);
    expect(hlStat.isSymbolicLink()).toBe(false);
    expect(hlStat.ino).toBe(srcStat.ino);

    // 3. Explicit copy on directory tree (independent copy, canonical dir SHA-256)
    const cpRes = await manager.add('skill-dir', { linkMode: 'copy' });
    expect(cpRes.linked).toBe(true);
    expect(cpRes.effectiveMode).toBe('copy');
    expect(cpRes.contentHash).toBe(await computeContentHash(path.join(sourceDir, 'skill-dir')));
    expect((await fs.lstat(cpRes.targetPath)).isDirectory()).toBe(true);
    expect((await fs.lstat(cpRes.targetPath)).isSymbolicLink()).toBe(false);
    expect(await fs.readFile(path.join(cpRes.targetPath, 'nested', 'helper.txt'), 'utf8')).toBe('helper');

    // Validation errors for incompatible explicit modes
    await expect(manager.add('skill-dir', { alias: 'bad-hl', linkMode: 'hardlink' }))
      .rejects.toThrow(/hardlink.*only supported for files/i);
    await expect(manager.add('a.txt', { alias: 'bad-junc', linkMode: 'junction' }))
      .rejects.toThrow(/junction.*only supported for directories/i);

    // Status and diff report all 3 as linked / clean
    const st = await manager.status();
    expect(st.entries.map(e => [e.alias, e.status, e.effectiveMode])).toEqual([
      ['a.txt', 'linked', 'symlink'],
      ['b.txt', 'linked', 'hardlink'],
      ['skill-dir', 'linked', 'copy'],
    ]);
    const diff = await manager.diff();
    expect(diff).toEqual({ toCreate: [], toUpdate: [], toDelete: [] });
  });

  it('follows deterministic auto fallback chain on file (EPERM -> hardlink, EPERM+EXDEV -> copy)', async () => {
    const root = await makeTempDir('ais-dotany-auto-file-');
    const sourceDir = path.join(root, 'src');
    const targetRoot = path.join(root, 'proj');
    await fs.ensureDir(sourceDir);
    await fs.ensureDir(targetRoot);
    await fs.writeFile(path.join(sourceDir, 'rule.md'), 'rule-body', 'utf8');

    // Case A: symlink fails with EPERM -> falls back to hardlink
    const callsA: string[] = [];
    const primA: LinkPrimitives = {
      platform: 'win32',
      async symlink() {
        callsA.push('symlink');
        throw makeErrno('EPERM', 'symlink requires privilege');
      },
      async hardlink(src, dst) {
        callsA.push('hardlink');
        await fs.link(src, dst);
      },
    };
    const mgrA = dotfile.create({
      name: 'auto-a',
      source: new FileSystemSource(sourceDir),
      targetRoot,
      targetDir: '.a',
      linkMode: 'auto',
      linkPrimitives: primA,
    });
    const resA = await mgrA.add('rule.md');
    expect(callsA).toEqual(['symlink', 'hardlink']);
    expect(resA.effectiveMode).toBe('hardlink');
    expect(resA.contentHash).toBeDefined();

    // Case B: symlink fails with EPERM AND hardlink fails with EXDEV -> falls back to copy
    const callsB: string[] = [];
    const primB: LinkPrimitives = {
      platform: 'win32',
      async symlink() {
        callsB.push('symlink');
        throw makeErrno('EPERM', 'symlink denied');
      },
      async hardlink() {
        callsB.push('hardlink');
        throw makeErrno('EXDEV', 'cross-device link not permitted');
      },
      async copy(src, dst) {
        callsB.push('copy');
        await fs.copy(src, dst);
      },
    };
    const mgrB = dotfile.create({
      name: 'auto-b',
      source: new FileSystemSource(sourceDir),
      targetRoot,
      targetDir: '.b',
      linkMode: 'auto',
      linkPrimitives: primB,
    });
    const resB = await mgrB.add('rule.md');
    expect(callsB).toEqual(['symlink', 'hardlink', 'copy']);
    expect(resB.effectiveMode).toBe('copy');
    expect(await fs.readFile(resB.targetPath, 'utf8')).toBe('rule-body');
  });

  it('follows deterministic auto fallback chain on directory (win32: symlink -> junction -> copy; posix: symlink -> copy)', async () => {
    const root = await makeTempDir('ais-dotany-auto-dir-');
    const sourceDir = path.join(root, 'src');
    const targetRoot = path.join(root, 'proj');
    await fs.ensureDir(path.join(sourceDir, 'my-skill'));
    await fs.writeFile(path.join(sourceDir, 'my-skill', 'SKILL.md'), '# skill', 'utf8');
    await fs.ensureDir(targetRoot);

    // Case A: win32 + symlink EPERM -> junction succeeds
    const callsWinJunc: string[] = [];
    const mgrWinJunc = dotfile.create({
      name: 'win-junc',
      source: new FileSystemSource(sourceDir),
      targetRoot,
      targetDir: '.win-junc',
      linkMode: 'auto',
      linkPrimitives: {
        platform: 'win32',
        async symlink() {
          callsWinJunc.push('symlink');
          throw makeErrno('EPERM', 'symlink denied');
        },
        async junction(src, dst) {
          callsWinJunc.push('junction');
          // On Linux host, simulate junction with a real symlink so lstat sees a link
          await fs.symlink(src, dst);
        },
      },
    });
    const resWinJunc = await mgrWinJunc.add('my-skill');
    expect(callsWinJunc).toEqual(['symlink', 'junction']);
    expect(resWinJunc.effectiveMode).toBe('junction');

    // Case B: win32 + symlink EPERM + junction EACCES -> recursive copy
    const callsWinCopy: string[] = [];
    const mgrWinCopy = dotfile.create({
      name: 'win-copy',
      source: new FileSystemSource(sourceDir),
      targetRoot,
      targetDir: '.win-copy',
      linkMode: 'auto',
      linkPrimitives: {
        platform: 'win32',
        async symlink() {
          callsWinCopy.push('symlink');
          throw makeErrno('EPERM', 'symlink denied');
        },
        async junction() {
          callsWinCopy.push('junction');
          throw makeErrno('EACCES', 'junction denied');
        },
        async copy(src, dst) {
          callsWinCopy.push('copy');
          await fs.copy(src, dst);
        },
      },
    });
    const resWinCopy = await mgrWinCopy.add('my-skill');
    expect(callsWinCopy).toEqual(['symlink', 'junction', 'copy']);
    expect(resWinCopy.effectiveMode).toBe('copy');
    expect(await fs.readFile(path.join(resWinCopy.targetPath, 'SKILL.md'), 'utf8')).toBe('# skill');

    // Case C: POSIX (linux) + symlink ENOTSUP -> skips junction, falls back directly to copy
    const callsPosix: string[] = [];
    const mgrPosix = dotfile.create({
      name: 'posix-copy',
      source: new FileSystemSource(sourceDir),
      targetRoot,
      targetDir: '.posix-copy',
      linkMode: 'auto',
      linkPrimitives: {
        platform: 'linux',
        async symlink() {
          callsPosix.push('symlink');
          throw makeErrno('ENOTSUP', 'filesystem does not support symlinks');
        },
        async junction() {
          callsPosix.push('junction');
          throw new Error('should never call junction on linux');
        },
        async copy(src, dst) {
          callsPosix.push('copy');
          await fs.copy(src, dst);
        },
      },
    });
    const resPosix = await mgrPosix.add('my-skill');
    expect(callsPosix).toEqual(['symlink', 'copy']);
    expect(resPosix.effectiveMode).toBe('copy');
  });

  it('protects user-modified managed copies from apply/remove/unstow while cleanly updating/removing unmodified copies', async () => {
    const root = await makeTempDir('ais-dotany-drift-');
    const sourceDir = path.join(root, 'src');
    const targetRoot = path.join(root, 'proj');
    const manifestFile = path.join(root, 'manifest.json');
    await fs.ensureDir(sourceDir);
    await fs.ensureDir(targetRoot);

    await fs.writeFile(path.join(sourceDir, 'clean.md'), 'v1-clean', 'utf8');
    await fs.writeFile(path.join(sourceDir, 'edited.md'), 'v1-edited', 'utf8');
    await fs.ensureDir(path.join(sourceDir, 'dir-edited'));
    await fs.writeFile(path.join(sourceDir, 'dir-edited', 'a.md'), 'dir-v1', 'utf8');

    const manager = dotfile.create({
      name: 'drift-test',
      source: new FileSystemSource(sourceDir),
      targetRoot,
      targetDir: '.rules',
      manifest: new JsonManifest(manifestFile),
      linkMode: 'copy',
    });

    const cleanRes = await manager.add('clean.md');
    const editedRes = await manager.add('edited.md');
    const dirRes = await manager.add('dir-edited');

    // Update source for clean.md -> clean managed copy updates seamlessly on apply()
    await fs.writeFile(path.join(sourceDir, 'clean.md'), 'v2-clean', 'utf8');
    expect((await manager.diff()).toUpdate).toContain('clean.md');

    // User edits edited.md and dir-edited/a.md locally
    await fs.writeFile(editedRes.targetPath, 'USER LOCAL EDITS', 'utf8');
    await fs.writeFile(path.join(dirRes.targetPath, 'a.md'), 'USER DIR EDITS', 'utf8');

    const st = await manager.status();
    const statusMap = Object.fromEntries(st.entries.map(e => [e.alias, e.status]));
    expect(statusMap['clean.md']).toBe('linked');
    expect(statusMap['edited.md']).toBe('conflict');
    expect(statusMap['dir-edited']).toBe('conflict');

    // apply() updates clean.md, refuses to overwrite edited.md and dir-edited
    const applyRes = await manager.apply();
    expect(await fs.readFile(cleanRes.targetPath, 'utf8')).toBe('v2-clean');
    expect(await fs.readFile(editedRes.targetPath, 'utf8')).toBe('USER LOCAL EDITS');
    expect(await fs.readFile(path.join(dirRes.targetPath, 'a.md'), 'utf8')).toBe('USER DIR EDITS');
    const byTarget = Object.fromEntries(applyRes.linked.map(r => [r.targetName, r.linked]));
    expect(byTarget['clean.md']).toBe(true);
    expect(byTarget['edited.md']).toBe(false);
    expect(byTarget['dir-edited']).toBe(false);

    // remove() without force preserves user-modified copy; clean copy is deleted
    await manager.remove('clean.md');
    expect(await fs.pathExists(cleanRes.targetPath)).toBe(false);

    await manager.remove('edited.md');
    expect(await fs.readFile(editedRes.targetPath, 'utf8')).toBe('USER LOCAL EDITS');

    // remove() WITH force deletes user-modified managed copy
    await manager.remove('dir-edited', { force: true });
    expect(await fs.pathExists(dirRes.targetPath)).toBe(false);

    // State file is automatically cleaned up when no non-symlink managed entries remain
    expect(await fs.pathExists(path.join(targetRoot, '.dotany-state.json'))).toBe(false);
  });

  it('rolls back copy and hardlink operations exactly on mid-op failure with zero leaked temp files', async () => {
    const root = await makeTempDir('ais-dotany-rollback-');
    const sourceDir = path.join(root, 'src');
    const targetRoot = path.join(root, 'proj');
    const manifestFile = path.join(root, 'manifest.json');
    await fs.ensureDir(sourceDir);
    await fs.ensureDir(targetRoot);

    await fs.writeFile(path.join(sourceDir, 'v1.md'), 'content-v1', 'utf8');
    await fs.writeFile(path.join(sourceDir, 'v2.md'), 'content-v2', 'utf8');

    const faultManifest = new FaultManifest(new JsonManifest(manifestFile));
    const manager = new DotfileManager({
      name: 'rollback-test',
      source: new FileSystemSource(sourceDir),
      targetRoot,
      targetDir: '.rules',
      manifest: faultManifest,
      linkMode: 'copy',
    });

    // 1. Fail on initial copy add -> target removed, state file absent, no leaked temps
    faultManifest.failNextWrite = true;
    await expect(manager.add('v1.md', { alias: 'rule.md', linkMode: 'copy' }))
      .rejects.toThrow(/Injected manifest write failure/);
    expect(await fs.pathExists(path.join(targetRoot, '.rules', 'rule.md'))).toBe(false);
    expect(await fs.pathExists(path.join(targetRoot, '.dotany-state.json'))).toBe(false);

    // 2. Fail on initial hardlink add -> target removed, state file absent
    faultManifest.failNextWrite = true;
    await expect(manager.add('v1.md', { alias: 'hl.md', linkMode: 'hardlink' }))
      .rejects.toThrow(/Injected manifest write failure/);
    expect(await fs.pathExists(path.join(targetRoot, '.rules', 'hl.md'))).toBe(false);
    expect(await fs.pathExists(path.join(targetRoot, '.dotany-state.json'))).toBe(false);

    // 3. Succeed with v1.md in copy mode, then fail manifest write when replacing with v2.md
    const first = await manager.add('v1.md', { alias: 'rule.md', linkMode: 'copy' });
    expect(await fs.readFile(first.targetPath, 'utf8')).toBe('content-v1');

    faultManifest.failNextWrite = true;
    await expect(manager.add('v2.md', { alias: 'rule.md', linkMode: 'copy' }))
      .rejects.toThrow(/Injected manifest write failure/);

    // Exact pre-op copy content and hash restored, zero leaked rollback temp files
    expect(await fs.readFile(first.targetPath, 'utf8')).toBe('content-v1');
    const dirEntries = await fs.readdir(path.join(targetRoot, '.rules'));
    expect(dirEntries).toEqual(['rule.md']);
    const st = await manager.status();
    expect(st.entries[0]?.status).toBe('linked');
  });

  it('supports per-target linkMode overrides via resolveLinkMode', async () => {
    const root = await makeTempDir('ais-dotany-pertarget-');
    const sourceDir = path.join(root, 'src');
    const targetRoot = path.join(root, 'proj');
    await fs.ensureDir(sourceDir);
    await fs.ensureDir(targetRoot);
    await fs.writeFile(path.join(sourceDir, 'cursor.mdc'), 'cursor-rule', 'utf8');
    await fs.writeFile(path.join(sourceDir, 'windsurf.md'), 'windsurf-rule', 'utf8');

    const manager = dotfile.create({
      name: 'per-target',
      source: new FileSystemSource(sourceDir),
      targetRoot,
      targetDir: '.rules',
      linkMode: 'symlink',
      resolveLinkMode: (targetName) => (targetName === 'windsurf.md' ? 'copy' : undefined),
    });

    const r1 = await manager.add('cursor.mdc');
    const r2 = await manager.add('windsurf.md');
    expect(r1.effectiveMode).toBe('symlink');
    expect((await fs.lstat(r1.targetPath)).isSymbolicLink()).toBe(true);
    expect(r2.effectiveMode).toBe('copy');
    expect((await fs.lstat(r2.targetPath)).isSymbolicLink()).toBe(false);
    expect(await fs.readFile(r2.targetPath, 'utf8')).toBe('windsurf-rule');
  });
});
