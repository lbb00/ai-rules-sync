import os from 'os';
import path from 'path';
import fs from 'fs-extra';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  dotfile,
  FileSystemSource,
  JsonManifest,
  type ManifestEntry,
  type ManifestStore,
} from '../dotany/index.js';

interface TlaSlot {
  kind: 'Empty' | 'UserFile' | 'BrokenLink' | 'Link' | 'Hardlink' | 'CleanManagedCopy' | 'UserModifiedCopy';
  src: string;
}

interface TlaStep {
  stateNum: number;
  action: string;
  args: string[];
  phase: string;
  fs: Record<string, TlaSlot>;
  manifest: Record<string, string>;
  sourceStore?: Record<string, string>;
  backupStore?: Record<string, string>;
  rolledBack: boolean;
}

interface TraceCorpus {
  spec: string;
  seed: number;
  depth: number;
  numTraces: number;
  traces: Array<{ id: number; steps: TlaStep[] }>;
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
  vi.restoreAllMocks();
  while (tempDirs.length > 0) {
    const d = tempDirs.pop()!;
    await fs.remove(d).catch(() => {});
  }
});

/**
 * Refinement mapping α: maps real filesystem + DotfileManager state to abstract TLA+ state.
 */
async function abstractDotfileState(opts: {
  manager: ReturnType<typeof dotfile.create>;
  sourceDir: string;
  targetDirAbs: string;
  outsidePath: string;
  insideNames: string[];
  outsideNames: string[];
  sourceNames: string[];
  manifest: ManifestStore;
}) {
  const entries = await opts.manifest.readAll();
  const absManifest: Record<string, string> = {};
  for (const t of opts.insideNames) {
    absManifest[t] = entries[t]?.sourceName ?? 'None';
  }

  const absFs: Record<string, TlaSlot> = {};
  for (const t of opts.insideNames) {
    const p = path.join(opts.targetDirAbs, t);
    const cls = await opts.manager.classifyTarget(p, entries[t]);
    if (cls.kind === 'missing') {
      absFs[t] = { kind: 'Empty', src: 'None' };
    } else if (cls.kind === 'symlink') {
      const targetExists = await fs.pathExists(cls.resolvedTarget);
      if (!targetExists) {
        absFs[t] = { kind: 'BrokenLink', src: 'None' };
      } else {
        const srcBase = path.basename(cls.resolvedTarget);
        absFs[t] = { kind: 'Link', src: srcBase };
      }
    } else if (cls.kind === 'hardlink') {
      absFs[t] = { kind: 'Hardlink', src: path.basename(cls.sourcePath) };
    } else if (cls.kind === 'managed-clean') {
      absFs[t] = { kind: 'CleanManagedCopy', src: path.basename(cls.meta.sourcePath) };
    } else if (cls.kind === 'managed-modified') {
      absFs[t] = { kind: 'UserModifiedCopy', src: path.basename(cls.meta.sourcePath) };
    } else {
      absFs[t] = { kind: 'UserFile', src: 'None' };
    }
  }

  for (const o of opts.outsideNames) {
    const p = path.join(opts.outsidePath, o);
    const st = await fs.lstat(p).catch(() => null);
    absFs[o] = st ? { kind: 'UserFile', src: 'None' } : { kind: 'Empty', src: 'None' };
  }

  const absSource: Record<string, string> = {};
  const absBackup: Record<string, string> = {};
  const srcFiles = await fs.readdir(opts.sourceDir);
  for (const s of opts.sourceNames) {
    const sp = path.join(opts.sourceDir, s);
    if (!(await fs.pathExists(sp))) {
      absSource[s] = 'Absent';
    } else {
      const body = await fs.readFile(sp, 'utf8');
      absSource[s] = body.startsWith('imported:') ? 'Imported' : 'Orig';
    }
    const hasBackup = srcFiles.some(f => f.startsWith(`${s}.ais-backup-`));
    absBackup[s] = hasBackup ? 'Orig' : 'None';
  }

  return { fs: absFs, manifest: absManifest, sourceStore: absSource, backupStore: absBackup };
}

async function replayCorpus(corpusPath: string, specKind: 'SyncEngine' | 'DotfileAnySync') {
  const corpus: TraceCorpus = await fs.readJson(corpusPath);
  const insideNames = specKind === 'SyncEngine' ? ['s1', 's2', 's3'] : ['t1', 't2'];
  const outsideNames = specKind === 'SyncEngine' ? [] : ['esc1'];
  const sourceNames = ['src1', 'src2'];

  for (const trace of corpus.traces) {
    const root = await makeTempDir(`ais-tla-replay-${specKind}-${trace.id}-`);
    const sourceDir = path.join(root, 'src');
    const targetRoot = path.join(root, 'proj');
    const outsideDir = path.join(root, 'outside');
    const stateFile = path.join(root, 'state.json');
    const manifestFile = path.join(root, 'manifest.json');
    const targetDirRel = '.rules';
    const targetDirAbs = path.join(targetRoot, targetDirRel);

    await fs.ensureDir(sourceDir);
    await fs.ensureDir(targetDirAbs);
    await fs.ensureDir(outsideDir);
    for (const s of sourceNames) {
      await fs.writeFile(path.join(sourceDir, s), `orig:${s}`, 'utf8');
    }

    const faultManifest = new FaultManifest(new JsonManifest(manifestFile));
    const manager = dotfile.create({
      name: `replay-${specKind}-${trace.id}`,
      source: new FileSystemSource(sourceDir),
      targetRoot,
      targetDir: targetDirRel,
      manifest: faultManifest,
      stateFile,
    });

    const steps = trace.steps;
    let i = 0;
    while (i < steps.length) {
      const step = steps[i];
      const act = step.action;
      const args = step.args;

      if (act === 'Init') {
        i++;
      } else if (act === 'CreateUserFile') {
        const [t] = args;
        const p = outsideNames.includes(t) ? path.join(outsideDir, t) : path.join(targetDirAbs, t);
        await fs.writeFile(p, `imported:user-${t}`, 'utf8');
        i++;
      } else if (act === 'CreateBrokenLink') {
        const [t] = args;
        await fs.symlink(path.join(root, 'nonexistent-dangling-target'), path.join(targetDirAbs, t));
        i++;
      } else if (act === 'UserEditCopy') {
        const [t] = args;
        await fs.writeFile(path.join(targetDirAbs, t), `user-edited-${t}-${step.stateNum}`, 'utf8');
        i++;
      } else if (act === 'AttemptUnsafeAdd') {
        const [t, src] = args;
        await expect(manager.add(src, { alias: `../../outside/${t}` })).rejects.toThrow(/escapes target root/i);
        i++;
      } else if (act === 'BeginAdd' || act === 'BeginAddCopy' || act === 'BeginAddHardlink') {
        const [t, src] = args;
        const mode = act === 'BeginAddCopy' ? 'copy' : act === 'BeginAddHardlink' ? 'hardlink' : 'symlink';
        if (step.phase === 'Idle') {
          // Protected slot (UserFile or UserModifiedCopy) -> add() is a conflict no-op
          const res = await manager.add(src, { alias: t, linkMode: mode });
          expect(res.linked).toBe(false);
          i++;
        } else {
          // Look ahead to CommitAdd or FailAddAndRollback
          const next = steps[i + 1];
          if (!next) break;
          if (next.action === 'CommitAdd') {
            await manager.add(src, { alias: t, linkMode: mode });
          } else if (next.action === 'FailAddAndRollback') {
            faultManifest.failNextWrite = true;
            await expect(manager.add(src, { alias: t, linkMode: mode })).rejects.toThrow(/Injected manifest write failure/);
          }
          i += 2;
        }
      } else if (act === 'BeginImport' || act === 'BeginImportBackup') {
        const [t, src] = args;
        const targetFilePath = path.join(targetDirAbs, t);
        const sourceFilePath = path.join(sourceDir, src);

        // Look ahead through the import sub-steps
        const next1 = steps[i + 1];
        if (!next1) break;

        if (next1.action === 'FailImportCopyAndRollback') {
          const origCopy = fs.copy.bind(fs);
          const spy = vi.spyOn(fs, 'copy').mockImplementation((async (s: string, d: string, o?: any) => {
            if (path.resolve(s) === path.resolve(targetFilePath) && path.resolve(d) === path.resolve(sourceFilePath)) {
              throw new Error('Injected import copy failure');
            }
            return (origCopy as any)(s, d, o);
          }) as any);
          try {
            await expect(manager.import(targetFilePath, src, { force: true, alias: t, linkMode: 'symlink' }))
              .rejects.toThrow('Injected import copy failure');
          } finally {
            spy.mockRestore();
          }
          i += 2;
        } else if (next1.action === 'FinishImportCopy') {
          const next2 = steps[i + 2];
          if (!next2) break;
          if (next2.action === 'CommitImport') {
            await manager.import(targetFilePath, src, { force: true, alias: t, linkMode: 'symlink' });
          } else if (next2.action === 'FailImportAndRollback') {
            faultManifest.failNextWrite = true;
            await expect(manager.import(targetFilePath, src, { force: true, alias: t, linkMode: 'symlink' }))
              .rejects.toThrow(/Injected manifest write failure/);
          }
          i += 3;
        } else if (next1.action === 'CommitImport') {
          await manager.import(targetFilePath, src, { force: true, alias: t, linkMode: 'symlink' });
          i += 2;
        } else if (next1.action === 'FailImportAndRollback') {
          faultManifest.failNextWrite = true;
          await expect(manager.import(targetFilePath, src, { force: true, alias: t, linkMode: 'symlink' }))
            .rejects.toThrow(/Injected manifest write failure/);
          i += 2;
        } else {
          i++;
        }
      } else if (act === 'Remove') {
        const [t] = args;
        await manager.remove(t);
        i++;
      } else if (act === 'Unstow') {
        await manager.unstow();
        i++;
      } else if (act === 'BeginApply') {
        // Advance through StepApply* .. FinishApply
        let j = i + 1;
        while (j < steps.length && steps[j].action === 'StepApply') j++;
        if (j < steps.length && steps[j].action === 'FinishApply') {
          await manager.apply();
          i = j + 1;
        } else {
          break;
        }
      } else {
        i++;
      }

      // Check refinement mapping against the settled TLA+ Idle state
      const settled = steps[i - 1];
      if (settled && settled.phase === 'Idle') {
        const actual = await abstractDotfileState({
          manager,
          sourceDir,
          targetDirAbs,
          outsidePath: outsideDir,
          insideNames,
          outsideNames,
          sourceNames,
          manifest: faultManifest,
        });
        expect(actual.fs, `${specKind} trace #${trace.id} state ${settled.stateNum} (${settled.action}) fs`).toEqual(settled.fs);
        expect(actual.manifest, `${specKind} trace #${trace.id} state ${settled.stateNum} (${settled.action}) manifest`).toEqual(settled.manifest);
        if (settled.sourceStore) {
          expect(actual.sourceStore, `${specKind} trace #${trace.id} state ${settled.stateNum} (${settled.action}) sourceStore`).toEqual(settled.sourceStore);
        }
        if (settled.backupStore) {
          expect(actual.backupStore, `${specKind} trace #${trace.id} state ${settled.stateNum} (${settled.action}) backupStore`).toEqual(settled.backupStore);
        }
      }
    }
  }
}

describe('A3: TLA+ Model-Based Trace Conformance (SyncEngine & DotfileAnySync -> real DotfileManager)', () => {
  it('replays all 12 seeded SyncEngine.tla traces and matches refinement mapping at every Idle state', async () => {
    await replayCorpus(path.resolve(process.cwd(), 'verification/traces/SyncEngine.traces.json'), 'SyncEngine');
  });

  it('replays all 12 seeded DotfileAnySync.tla traces and matches refinement mapping at every Idle state', async () => {
    await replayCorpus(path.resolve(process.cwd(), 'verification/traces/DotfileAnySync.traces.json'), 'DotfileAnySync');
  });
});
