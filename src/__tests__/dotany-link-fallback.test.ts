import os from 'os';
import path from 'path';
import fs from 'fs-extra';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  defaultCopy,
  getDefaultStateFilePath,
  isHardlinkFallbackError,
  isSymlinkFallbackError,
} from '../dotany/link-strategy.js';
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

    // 2. Explicit hardlink (file shares inode, tracked by dev/ino without snapshot contentHash)
    const hlRes = await manager.add('b.txt', { linkMode: 'hardlink' });
    expect(hlRes.linked).toBe(true);
    expect(hlRes.effectiveMode).toBe('hardlink');
    expect(hlRes.contentHash).toBeUndefined();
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

  it('follows deterministic auto fallback chain on file (symlink -> copy; never implicitly hardlinks)', async () => {
    const root = await makeTempDir('ais-dotany-auto-file-');
    const sourceDir = path.join(root, 'src');
    const targetRoot = path.join(root, 'proj');
    await fs.ensureDir(sourceDir);
    await fs.ensureDir(targetRoot);
    await fs.writeFile(path.join(sourceDir, 'rule.md'), 'rule-body', 'utf8');

    const calls: string[] = [];
    const prim: LinkPrimitives = {
      platform: 'win32',
      async symlink() {
        calls.push('symlink');
        throw makeErrno('EPERM', 'symlink requires privilege');
      },
      async hardlink() {
        calls.push('hardlink');
        throw new Error('auto mode must not call hardlink');
      },
      async copy(src, dst) {
        calls.push('copy');
        await fs.copy(src, dst);
      },
    };
    const mgr = dotfile.create({
      name: 'auto-file',
      source: new FileSystemSource(sourceDir),
      targetRoot,
      targetDir: '.a',
      linkMode: 'auto',
      linkPrimitives: prim,
    });
    const res = await mgr.add('rule.md');
    expect(calls).toEqual(['symlink', 'copy']);
    expect(res.effectiveMode).toBe('copy');
    expect(res.contentHash).toBeDefined();
    expect(await fs.readFile(res.targetPath, 'utf8')).toBe('rule-body');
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

  it('matches plain-text EPERM/EXDEV fallback errors without .code using word boundaries', () => {
    expect(isSymlinkFallbackError(new Error('EPERM: symlink failed'))).toBe(true);
    expect(isSymlinkFallbackError(new Error('ENOTSUP while creating link'))).toBe(true);
    expect(isSymlinkFallbackError(new Error('FOOEPERM: not a word boundary'))).toBe(false);
    expect(isHardlinkFallbackError(new Error('EXDEV: link failed'))).toBe(true);
    expect(isHardlinkFallbackError(new Error('EMLINK: too many links'))).toBe(true);
    expect(isHardlinkFallbackError(new Error('MYEXDEV: not a word boundary'))).toBe(false);
  });

  it('tracks explicit hardlinks by inode identity so upstream source edits never cause false managed-modified conflicts', async () => {
    const root = await makeTempDir('ais-dotany-hl-inode-');
    const sourceDir = path.join(root, 'src');
    const targetRoot = path.join(root, 'proj');
    await fs.ensureDir(sourceDir);
    await fs.ensureDir(targetRoot);
    const srcFile = path.join(sourceDir, 'shared.md');
    await fs.writeFile(srcFile, 'version-1', 'utf8');

    const manifest = new JsonManifest(path.join(root, 'manifest.json'));
    const manager = dotfile.create({
      name: 'hl-inode',
      source: new FileSystemSource(sourceDir),
      targetRoot,
      targetDir: '.rules',
      manifest,
    });

    const res = await manager.add('shared.md', { linkMode: 'hardlink' });
    expect(res.effectiveMode).toBe('hardlink');
    expect(res.contentHash).toBeUndefined();

    // Upstream edits source file in-place (same inode)
    await fs.writeFile(srcFile, 'version-2-from-upstream', 'utf8');

    // Target sees updated content and is STILL linked cleanly (no false managed-modified conflict)
    expect(await fs.readFile(res.targetPath, 'utf8')).toBe('version-2-from-upstream');
    const st = await manager.status();
    expect(st.entries[0]?.status).toBe('linked');
    expect(st.entries[0]?.effectiveMode).toBe('hardlink');
    expect(await manager.diff()).toEqual({ toCreate: [], toUpdate: [], toDelete: [] });

    // Re-adding is an idempotent no-op, and remove() cleanly unlinks without needing force
    const reAdd = await manager.add('shared.md', { linkMode: 'hardlink' });
    expect(reAdd.linked).toBe(true);
    expect(reAdd.effectiveMode).toBe('hardlink');

    await manager.remove('shared.md');
    expect(await fs.pathExists(res.targetPath)).toBe(false);
    expect(await fs.readFile(srcFile, 'utf8')).toBe('version-2-from-upstream');
  });

  it('restores both sourcePath and targetFilePath on import(force: true) copy failure with zero leaked backups', async () => {
    const root = await makeTempDir('ais-dotany-import-fail-');
    const sourceDir = path.join(root, 'src');
    const targetRoot = path.join(root, 'proj');
    await fs.ensureDir(sourceDir);
    await fs.ensureDir(path.join(targetRoot, '.rules'));

    const existingSource = path.join(sourceDir, 'rule.md');
    const localTarget = path.join(targetRoot, '.rules', 'rule.md');
    await fs.writeFile(existingSource, 'original-repo-content', 'utf8');
    await fs.writeFile(localTarget, 'new-local-content', 'utf8');

    const manager = dotfile.create({
      name: 'import-rollback',
      source: new FileSystemSource(sourceDir),
      targetRoot,
      targetDir: '.rules',
      manifest: new JsonManifest(path.join(root, 'manifest.json')),
    });

    const origCopy = fs.copy.bind(fs);
    const spy = vi.spyOn(fs, 'copy').mockImplementation((async (src: string, dest: string, opts?: any) => {
      if (path.resolve(src) === path.resolve(localTarget) && path.resolve(dest) === path.resolve(existingSource)) {
        throw new Error('Simulated disk full during import copy');
      }
      return (origCopy as any)(src, dest, opts);
    }) as any);

    try {
      await expect(manager.import(localTarget, 'rule.md', { force: true }))
        .rejects.toThrow('Simulated disk full during import copy');
    } finally {
      spy.mockRestore();
    }

    // Both original repo source and user's local file must be completely intact
    expect(await fs.readFile(existingSource, 'utf8')).toBe('original-repo-content');
    expect(await fs.readFile(localTarget, 'utf8')).toBe('new-local-content');
    // Zero leaked .ais-backup-* files
    const srcEntries = await fs.readdir(sourceDir);
    expect(srcEntries.filter(f => f.includes('.ais-backup-'))).toEqual([]);
  });

  it('stores state outside the project tree and migrates legacy .dotany-state.json automatically', async () => {
    const root = await makeTempDir('ais-dotany-state-loc-');
    const sourceDir = path.join(root, 'src');
    const targetRoot = path.join(root, 'proj');
    const stateDir = path.join(root, 'ais-state');
    await fs.ensureDir(sourceDir);
    await fs.ensureDir(path.join(targetRoot, '.rules'));
    await fs.writeFile(path.join(sourceDir, 'a.md'), 'hello', 'utf8');

    const prevEnv = process.env.DOTANY_STATE_DIR;
    process.env.DOTANY_STATE_DIR = stateDir;
    try {
      // Seed a legacy .dotany-state.json inside targetRoot
      const legacyFile = path.join(targetRoot, '.dotany-state.json');
      const targetFile = path.join(targetRoot, '.rules', 'a.md');
      await fs.writeFile(targetFile, 'hello', 'utf8');
      const hash = await computeContentHash(targetFile);
      await fs.writeJson(legacyFile, {
        '.rules/a.md': {
          effectiveMode: 'copy',
          sourcePath: path.join(sourceDir, 'a.md'),
          contentHash: hash,
        },
      });

      const manager = dotfile.create({
        name: 'migrate-test',
        source: new FileSystemSource(sourceDir),
        targetRoot,
        targetDir: '.rules',
      });

      // Reading/classifying migrates legacy state out of project tree and deletes .dotany-state.json
      const cls = await manager.classifyTarget(targetFile);
      expect(cls.kind).toBe('managed-clean');
      expect(await fs.pathExists(legacyFile)).toBe(false);
      expect(await fs.pathExists(getDefaultStateFilePath(targetRoot))).toBe(true);

      // Removing target cleans up the out-of-tree state file too
      await manager.unstow();
      expect(await fs.pathExists(targetFile)).toBe(false);
      expect(await fs.pathExists(getDefaultStateFilePath(targetRoot))).toBe(false);
    } finally {
      if (prevEnv === undefined) delete process.env.DOTANY_STATE_DIR;
      else process.env.DOTANY_STATE_DIR = prevEnv;
    }
  });

  it('defaultCopy does not delete pre-existing target on EEXIST, and win32 junction rollback restores via junction', async () => {
    const root = await makeTempDir('ais-dotany-p1-5-');
    const sourceDir = path.join(root, 'src');
    const targetRoot = path.join(root, 'proj');
    await fs.ensureDir(path.join(sourceDir, 'dir-a'));
    await fs.ensureDir(path.join(sourceDir, 'dir-b'));
    await fs.ensureDir(targetRoot);
    await fs.writeFile(path.join(sourceDir, 'a.txt'), 'src-a', 'utf8');
    const existingTarget = path.join(targetRoot, 'existing.txt');
    await fs.writeFile(existingTarget, 'user-precious-data', 'utf8');

    // 1. defaultCopy on pre-existing target must throw and leave existingTarget intact
    await expect(defaultCopy(path.join(sourceDir, 'a.txt'), existingTarget, false)).rejects.toThrow();
    expect(await fs.readFile(existingTarget, 'utf8')).toBe('user-precious-data');

    // 2. win32 directory link rollback uses junction primitive
    const junctionRestoreCalls: Array<{ src: string; dst: string }> = [];
    const targetLink = path.join(targetRoot, '.skills', 'my-skill');
    await fs.ensureDir(path.dirname(targetLink));
    await fs.symlink(path.join(sourceDir, 'dir-a'), targetLink);

    const manager = dotfile.create({
      name: 'win32-junc-rollback',
      source: new FileSystemSource(sourceDir),
      targetRoot,
      targetDir: '.skills',
      linkPrimitives: {
        platform: 'win32',
        async symlink() {
          throw new Error('non-fallback fatal symlink failure');
        },
        async junction(src, dst) {
          junctionRestoreCalls.push({ src, dst });
          await fs.symlink(src, dst);
        },
      },
    });

    await expect(manager.add('dir-b', { alias: 'my-skill', linkMode: 'symlink' }))
      .rejects.toThrow('non-fallback fatal symlink failure');
    expect(junctionRestoreCalls).toEqual([
      { src: path.join(sourceDir, 'dir-a'), dst: targetLink },
    ]);
    expect((await fs.lstat(targetLink)).isSymbolicLink()).toBe(true);
  });

  it('rejects path traversal in diff()/status() and streams computeContentHash with clear errors', async () => {
    const root = await makeTempDir('ais-dotany-p2-');
    const sourceDir = path.join(root, 'src');
    const targetRoot = path.join(root, 'proj');
    await fs.ensureDir(sourceDir);
    await fs.ensureDir(targetRoot);

    const manifest = new JsonManifest(path.join(root, 'manifest.json'));
    await manifest.write('../../escape.md', { sourceName: 'a.md' });
    const manager = dotfile.create({
      name: 'safe-diff-status',
      source: new FileSystemSource(sourceDir),
      targetRoot,
      targetDir: '.rules',
      manifest,
    });
    await expect(manager.diff()).rejects.toThrow(/escapes target root/i);
    await expect(manager.status()).rejects.toThrow(/escapes target root/i);

    await expect(computeContentHash(path.join(root, 'does-not-exist.txt'))).rejects.toThrow();
  });

  it('apply({ linkMode }) overrides persisted per-entry linkMode in both resolveFromManifest and add branches', async () => {
    const root = await makeTempDir('ais-dotany-apply-override-');
    const sourceDir = path.join(root, 'src');
    const targetRoot = path.join(root, 'proj');
    await fs.ensureDir(sourceDir);
    await fs.ensureDir(targetRoot);
    await fs.writeFile(path.join(sourceDir, 'rule.md'), 'content-v1', 'utf8');

    const manifest = new JsonManifest(path.join(root, 'manifest.json'));
    await manifest.write('rule.md', {
      sourceName: 'rule.md',
      meta: { linkMode: 'symlink' },
    });

    const symlinkAttempts: string[] = [];
    const noSymlinkPrimitives = {
      async symlink(_src: string, dst: string) {
        symlinkAttempts.push(dst);
        throw Object.assign(new Error('EPERM: operation not permitted'), { code: 'EPERM' });
      },
    };

    // 1. Standard FileSystemSource (uses add() branch in apply())
    const mgrAddBranch = dotfile.create({
      name: 'apply-override-add',
      source: new FileSystemSource(sourceDir),
      targetRoot,
      targetDir: '.rules',
      manifest,
      linkMode: 'symlink',
      linkPrimitives: noSymlinkPrimitives,
    });

    const res1 = await mgrAddBranch.apply({ linkMode: 'copy' });
    expect(res1.skipped).toEqual([]);
    expect(res1.linked).toHaveLength(1);
    expect(res1.linked[0]?.linked).toBe(true);
    expect(res1.linked[0]?.effectiveMode).toBe('copy');
    expect(symlinkAttempts).toEqual([]);
    expect((await fs.lstat(res1.linked[0]!.targetPath)).isSymbolicLink()).toBe(false);

    // 2. Source with resolveFromManifest (mirrors GitRepoSource used by installEntriesForAdapter)
    const targetRoot2 = path.join(root, 'proj2');
    await fs.ensureDir(targetRoot2);
    const fsSource = new FileSystemSource(sourceDir);
    const mgrManifestBranch = dotfile.create({
      name: 'apply-override-manifest',
      source: {
        resolve: (name, cfg) => fsSource.resolve(name, cfg),
        resolveFromManifest: (entry) => fsSource.resolve(entry.sourceName, {}),
      },
      targetRoot: targetRoot2,
      targetDir: '.rules',
      manifest,
      linkMode: 'symlink',
      linkPrimitives: noSymlinkPrimitives,
    });

    const res2 = await mgrManifestBranch.apply({ linkMode: 'copy' });
    expect(res2.skipped).toEqual([]);
    expect(res2.linked).toHaveLength(1);
    expect(res2.linked[0]?.linked).toBe(true);
    expect(res2.linked[0]?.effectiveMode).toBe('copy');
    expect(symlinkAttempts).toEqual([]);

    // 3. Without an explicit apply() override, persisted per-entry linkMode still wins over manager default
    const targetRoot3 = path.join(root, 'proj3');
    await fs.ensureDir(targetRoot3);
    const manifestCopy = new JsonManifest(path.join(root, 'manifest-copy.json'));
    await manifestCopy.write('rule.md', {
      sourceName: 'rule.md',
      meta: { linkMode: 'copy' },
    });
    const mgrDefault = dotfile.create({
      name: 'apply-entry-default',
      source: new FileSystemSource(sourceDir),
      targetRoot: targetRoot3,
      targetDir: '.rules',
      manifest: manifestCopy,
      linkMode: 'symlink',
    });
    const res3 = await mgrDefault.apply();
    expect(res3.linked[0]?.effectiveMode).toBe('copy');
  });

  it('retains hardlink ownership after atomic source replacement so install refreshes and remove unlinks cleanly', async () => {
    const root = await makeTempDir('ais-dotany-hl-atomic-');
    const sourceDir = path.join(root, 'src');
    const targetRoot = path.join(root, 'proj');
    await fs.ensureDir(sourceDir);
    await fs.ensureDir(targetRoot);
    const srcFile = path.join(sourceDir, 'shared.md');
    await fs.writeFile(srcFile, 'version-1', 'utf8');

    const manifest = new JsonManifest(path.join(root, 'manifest.json'));
    const manager = dotfile.create({
      name: 'hl-atomic-replace',
      source: new FileSystemSource(sourceDir),
      targetRoot,
      targetDir: '.rules',
      manifest,
    });

    const initial = await manager.add('shared.md', { linkMode: 'hardlink' });
    expect(initial.effectiveMode).toBe('hardlink');

    // Atomically replace source file (new inode; target remains on original inode)
    const tmpSrc1 = path.join(sourceDir, 'shared.md.tmp1');
    await fs.writeFile(tmpSrc1, 'version-2-atomic', 'utf8');
    await fs.rename(tmpSrc1, srcFile);

    // Target is still recognized as managed hardlink (not unmanaged), marked out-of-sync
    const clsAfterReplace = await manager.classifyTarget(initial.targetPath);
    expect(clsAfterReplace.kind).toBe('hardlink');
    if (clsAfterReplace.kind === 'hardlink') {
      expect(clsAfterReplace.inSync).toBe(false);
    }
    expect(await manager.diff()).toEqual({ toCreate: [], toUpdate: ['shared.md'], toDelete: [] });

    // Re-applying refreshes the target to the new source inode and content
    const refreshed = await manager.apply({ linkMode: 'hardlink' });
    expect(refreshed.skipped).toEqual([]);
    expect(refreshed.linked[0]?.linked).toBe(true);
    expect(refreshed.linked[0]?.effectiveMode).toBe('hardlink');
    expect(await fs.readFile(initial.targetPath, 'utf8')).toBe('version-2-atomic');
    const [tStat, sStat] = await Promise.all([fs.lstat(initial.targetPath), fs.lstat(srcFile)]);
    expect(tStat.ino).toBe(sStat.ino);
    expect(await manager.diff()).toEqual({ toCreate: [], toUpdate: [], toDelete: [] });

    // Atomically replace source again, then remove(): detached managed hardlink must unlink cleanly
    const tmpSrc2 = path.join(sourceDir, 'shared.md.tmp2');
    await fs.writeFile(tmpSrc2, 'version-3-atomic', 'utf8');
    await fs.rename(tmpSrc2, srcFile);

    await manager.remove('shared.md');
    expect(await fs.pathExists(initial.targetPath)).toBe(false);
    expect(await fs.readFile(srcFile, 'utf8')).toBe('version-3-atomic');

    // User replacing the target with a brand-new file (different inode) is STILL protected as unmanaged
    const reLinked = await manager.add('shared.md', { linkMode: 'hardlink' });
    const tmpTarget = path.join(targetRoot, '.rules', 'shared.md.user-tmp');
    await fs.writeFile(tmpTarget, 'user-custom-content', 'utf8');
    await fs.rename(tmpTarget, reLinked.targetPath);

    const clsUserReplaced = await manager.classifyTarget(reLinked.targetPath);
    expect(clsUserReplaced.kind).toBe('unmanaged');
    const conflictAdd = await manager.add('shared.md', { linkMode: 'hardlink' });
    expect(conflictAdd.linked).toBe(false);
    await manager.remove('shared.md');
    expect(await fs.readFile(reLinked.targetPath, 'utf8')).toBe('user-custom-content');
  });

});
