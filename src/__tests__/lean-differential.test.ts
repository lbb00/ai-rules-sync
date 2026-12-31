import { spawnSync } from 'node:child_process';
import fs from 'fs-extra';
import os from 'os';
import path from 'path';
import * as fc from 'fast-check';
import { afterEach, describe, expect, it } from 'vitest';
import { mergeLayeredConfigs, resolveSourceDir, type ProjectConfig } from '../project-config.js';
import { assertSafeTargetPath } from '../dotany/manager.js';
import { dotfile, FileSystemSource } from '../dotany/index.js';

const LEAN_DIR = path.resolve(process.cwd(), 'verification', 'lean');
const ORACLE_BIN = path.join(
  LEAN_DIR,
  '.lake',
  'build',
  'bin',
  process.platform === 'win32' ? 'ais-lean-oracle.exe' : 'ais-lean-oracle'
);

function resolveLake(): string | null {
  const onPath = spawnSync('lake', ['--version'], { stdio: 'ignore' });
  if (!onPath.error && onPath.status === 0) return 'lake';
  const elan = path.join(os.homedir(), '.elan', 'bin', process.platform === 'win32' ? 'lake.exe' : 'lake');
  return fs.existsSync(elan) ? elan : null;
}

function ensureOracle(): string | null {
  if (fs.existsSync(ORACLE_BIN)) return ORACLE_BIN;
  const lake = resolveLake();
  if (!lake) return null;
  const res = spawnSync(lake, ['build', 'ais-lean-oracle'], { cwd: LEAN_DIR, stdio: 'pipe' });
  if (res.status !== 0) return null;
  return fs.existsSync(ORACLE_BIN) ? ORACLE_BIN : null;
}

function queryLeanOracle(oracleBin: string, requests: unknown[]): unknown[] {
  const res = spawnSync(oracleBin, [], {
    input: JSON.stringify(requests) + '\n',
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  if (res.status !== 0) {
    throw new Error(`Lean oracle failed (exit ${res.status}): ${res.stderr || res.stdout}`);
  }
  return JSON.parse(res.stdout.trim());
}

const oraclePath = ensureOracle();
const describeDiff = oraclePath ? describe : describe.skip;

if (!oraclePath) {
  console.warn('[lean-differential] Skipping Lean <-> TS differential tests: Lean 4 (lake) / ais-lean-oracle not available locally.');
}

function collectSamples<T>(arb: fc.Arbitrary<T>, numRuns: number, seed = 20261231): T[] {
  const out: T[] = [];
  fc.assert(fc.property(arb, v => { out.push(v); }), { numRuns, seed });
  return out;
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

describeDiff('A4: Lean 4 <-> TypeScript Differential Testing (ais-lean-oracle)', () => {
  const safeKeyArb = fc.stringMatching(/^[a-z][a-z0-9_-]{0,8}$/);
  const valArb = fc.stringMatching(/^https:\/\/example\.com\/[a-z0-9]{1,8}$/);
  const layerArb = fc.dictionary(safeKeyArb, valArb, { maxKeys: 6 });

  it('mergeThreeLayer (Lean) == mergeLayeredConfigs (TS) across 60 random 3-layer configs', () => {
    const samples = collectSamples(fc.tuple(layerArb, layerArb, layerArb), 60);

    const reqs = samples.map(([u, p, l]) => {
      const keys = [...new Set([...Object.keys(u), ...Object.keys(p), ...Object.keys(l)])].sort();
      return {
        op: 'mergeThreeLayer',
        user: Object.entries(u),
        project: Object.entries(p),
        local: Object.entries(l),
        keys,
      };
    });

    const leanOutputs = queryLeanOracle(oraclePath!, reqs) as Array<Array<[string, string | null]>>;

    for (let i = 0; i < samples.length; i++) {
      const [u, p, l] = samples[i];
      const toCfg = (m: Record<string, string>): ProjectConfig =>
        Object.keys(m).length > 0 ? { cursor: { rules: m } } : {};
      const tsMerged = mergeLayeredConfigs(toCfg(u), toCfg(p), toCfg(l));
      const tsRules = ((tsMerged.cursor as { rules?: Record<string, string> } | undefined)?.rules ?? {});

      for (const [k, leanVal] of leanOutputs[i]) {
        const tsVal = tsRules[k] ?? null;
        expect(tsVal, `sample #${i} key "${k}"`).toBe(leanVal);
      }
    }
  });

  it('resolveSourceDir (Lean) == resolveSourceDir (TS) across 60 random 4-tier inputs', () => {
    const optDir = fc.option(fc.stringMatching(/^[a-z]{1,6}(\/[a-z]{1,6})?$/), { nil: null });
    const defDir = fc.stringMatching(/^default\/[a-z]{1,6}$/);
    const samples = collectSamples(fc.tuple(optDir, optDir, optDir, defDir), 60);

    const reqs = samples.map(([override, explicit, wildcard, def]) => ({
      op: 'resolveSourceDir',
      override,
      explicit,
      wildcard,
      default: def,
    }));

    const leanOutputs = queryLeanOracle(oraclePath!, reqs) as string[];

    for (let i = 0; i < samples.length; i++) {
      const [override, explicit, wildcard, def] = samples[i];
      const repoConfig: any = {};
      if (explicit) repoConfig.cursor = { rules: explicit };
      if (wildcard) repoConfig['*'] = { rules: wildcard };
      const overrideConfig: any = override ? { cursor: { rules: override } } : undefined;
      const tsOut = resolveSourceDir(repoConfig, 'cursor', 'rules', def, overrideConfig);
      expect(tsOut.dir, `sample #${i}`).toBe(leanOutputs[i]);
    }
  });

  it('validateTargetPath (Lean) == assertSafeTargetPath (TS) across 40 safe & adversarial paths', async () => {
    const root = await makeTempDir('ais-lean-path-');
    const realRoot = await fs.realpath(root);
    const rootSegs = realRoot.split(path.sep).filter(Boolean);

    const cases: Array<{ rel: string; hasNull: boolean }> = [
      { rel: '.rules/a.md', hasNull: false },
      { rel: 'nested/deep/file.txt', hasNull: false },
      { rel: '../escape.md', hasNull: false },
      { rel: '../../etc/passwd', hasNull: false },
      { rel: '.rules/../../escape.md', hasNull: false },
      { rel: 'bad\0file.md', hasNull: true },
    ];
    const randCases = collectSamples(
      fc.record({
        seg1: fc.constantFrom('.rules', 'sub', '..', '../..'),
        seg2: fc.stringMatching(/^[a-z0-9_-]{1,6}\.md$/),
        hasNull: fc.boolean(),
      }),
      34
    );
    for (const c of randCases) {
      cases.push({ rel: c.hasNull ? `${c.seg1}/${c.seg2}\0` : `${c.seg1}/${c.seg2}`, hasNull: c.hasNull });
    }

    const reqs = cases.map(({ rel, hasNull }) => {
      const resolved = path.resolve(realRoot, rel.replace(/\0/g, ''));
      const targetSegs = resolved.split(path.sep).filter(Boolean);
      const parentSegs = path.dirname(resolved).split(path.sep).filter(Boolean);
      return {
        op: 'validateTargetPath',
        root: rootSegs,
        target: targetSegs,
        parentReal: parentSegs,
        hasNull,
        isAbs: false,
      };
    });

    const leanOutputs = queryLeanOracle(oraclePath!, reqs) as boolean[];

    for (let i = 0; i < cases.length; i++) {
      const candidate = path.resolve(realRoot, cases[i].rel);
      let tsAccepted = true;
      try {
        await assertSafeTargetPath(realRoot, candidate);
      } catch {
        tsAccepted = false;
      }
      expect(tsAccepted, `case #${i} rel="${cases[i].rel}"`).toBe(leanOutputs[i]);
    }
  });

  it('classifyHardlink (Lean) == DotfileManager.classifyTarget (TS) across 40 live & replaced-inode cases', async () => {
    const root = await makeTempDir('ais-lean-hl-');
    const sourceDir = path.join(root, 'src');
    const targetRoot = path.join(root, 'proj');
    const stateFile = path.join(root, 'state.json');
    await fs.ensureDir(sourceDir);
    await fs.ensureDir(targetRoot);

    const manager = dotfile.create({
      name: 'lean-hl-diff',
      source: new FileSystemSource(sourceDir),
      targetRoot,
      targetDir: '.rules',
      stateFile,
    });

    const flags = collectSamples(fc.boolean(), 40);
    const reqs: unknown[] = [];
    const tsClasses: string[] = [];

    for (let i = 0; i < flags.length; i++) {
      const replaceInode = flags[i];
      const name = `f${i}.md`;
      const srcPath = path.join(sourceDir, name);
      await fs.writeFile(srcPath, `v1-${i}`, 'utf8');
      const res = await manager.add(name, { linkMode: 'hardlink' });

      if (replaceInode) {
        // User replaces target with a brand-new file (different inode)
        await fs.remove(res.targetPath);
        await fs.writeFile(res.targetPath, `user-replaced-${i}`, 'utf8');
      } else {
        // Upstream edits source in-place (same inode)
        await fs.writeFile(srcPath, `upstream-v2-${i}`, 'utf8');
      }

      const [tStat, sStat] = await Promise.all([fs.lstat(res.targetPath), fs.lstat(srcPath)]);
      reqs.push({
        op: 'classifyHardlink',
        targetDev: tStat.dev,
        targetIno: tStat.ino,
        srcDev: sStat.dev,
        srcIno: sStat.ino,
      });

      const cls = await manager.classifyTarget(res.targetPath);
      tsClasses.push(cls.kind === 'hardlink' ? 'liveHardlink' : 'unmanaged');
    }

    const leanOutputs = queryLeanOracle(oraclePath!, reqs) as string[];
    expect(tsClasses).toEqual(leanOutputs);
  });
});
