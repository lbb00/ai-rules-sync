#!/usr/bin/env node
/**
 * B2: Runs the verification suite and writes canonical verification/results.json
 * with inputHashes so docs-gen.mjs --check detects stale stats automatically.
 */
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function sha256Files(relPaths) {
  const h = crypto.createHash('sha256');
  for (const rel of [...relPaths].sort()) {
    const abs = path.join(repoRoot, rel);
    h.update(rel + '\0');
    h.update(fs.readFileSync(abs));
    h.update('\0');
  }
  return h.digest('hex').slice(0, 16);
}

export function computeVerificationInputHashes() {
  const tlaFiles = fs.readdirSync(path.join(repoRoot, 'verification/tla'))
    .filter(f => f.endsWith('.tla') || f.endsWith('.cfg'))
    .map(f => 'verification/tla/' + f);
  const leanFiles = fs.readdirSync(path.join(repoRoot, 'verification/lean/AiRulesSync'))
    .filter(f => f.endsWith('.lean'))
    .map(f => 'verification/lean/AiRulesSync/' + f);
  const fuzzFiles = fs.readdirSync(path.join(repoRoot, 'src/__tests__/fuzz'))
    .filter(f => f.endsWith('.ts'))
    .map(f => 'src/__tests__/fuzz/' + f);
  return {
    tla: sha256Files(tlaFiles),
    lean: sha256Files(leanFiles),
    fuzz: sha256Files(fuzzFiles),
    specProtocols: sha256Files(['spec/tools.json', 'spec/config.schema.json', 'spec/cli.json']),
  };
}

function runCapture(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    ...opts,
  });
  if (res.status !== 0) {
    if (res.stdout) process.stdout.write(res.stdout);
    if (res.stderr) process.stderr.write(res.stderr);
    throw new Error('Command failed (' + res.status + '): ' + cmd + ' ' + args.join(' '));
  }
  return (res.stdout || '') + '\n' + (res.stderr || '');
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  console.log('1/4 Running full Vitest suite (with AIS_VERIFY_INVARIANTS=1)...');
  const vitestOut = runCapture('./node_modules/.bin/vitest', ['run', 'src', 'tests'], {
    env: { ...process.env, AIS_VERIFY_INVARIANTS: '1', NO_COLOR: '1' },
  });
  const vfMatch = vitestOut.match(/Test Files\s+(\d+)\s+passed\s+\((\d+)\)/);
  const vtMatch = vitestOut.match(/Tests\s+(\d+)\s+passed\s+\((\d+)\)/);
  const vitestFiles = vfMatch ? Number(vfMatch[1]) : 0;
  const vitestTests = vtMatch ? Number(vtMatch[1]) : 0;

  console.log('2/4 Running fuzz suite...');
  const fuzzOut = runCapture('./node_modules/.bin/vitest', ['run', 'src/__tests__/fuzz'], {
    env: { ...process.env, AIS_VERIFY_INVARIANTS: '1', NO_COLOR: '1' },
  });
  const ffMatch = fuzzOut.match(/Test Files\s+(\d+)\s+passed/);
  const ftMatch = fuzzOut.match(/Tests\s+(\d+)\s+passed/);
  const fuzzSuites = ffMatch ? Number(ffMatch[1]) : 0;
  const fuzzTests = ftMatch ? Number(ftMatch[1]) : 0;

  console.log('3/4 Running TLA+ / TLC...');
  const tlaOut = runCapture('node', ['scripts/verify-tla.mjs']);
  const tlaSpecs = {};
  for (const spec of ['SyncEngine', 'DotfileAnySync']) {
    const cfgText = fs.readFileSync(path.join(repoRoot, 'verification/tla/' + spec + '.cfg'), 'utf8');
    const invBlock = cfgText.match(/INVARIANTS\s*([\s\S]*?)$/)?.[1] ?? '';
    const invariants = invBlock.split('\n').map(l => l.replace(/\\\*.*$/, '').trim()).filter(Boolean);
    const sectionStart = tlaOut.indexOf('verification/tla/' + spec + '.tla');
    const section = sectionStart >= 0 ? tlaOut.slice(sectionStart) : tlaOut;
    const stMatch = section.match(/(\d+)\s+states generated,\s+(\d+)\s+distinct states found/);
    tlaSpecs[spec] = {
      states: stMatch ? Number(stMatch[1]) : 0,
      distinctStates: stMatch ? Number(stMatch[2]) : 0,
      invariants: invariants.length,
      invariantNames: invariants,
      violations: 0,
    };
  }

  console.log('4/4 Running Lean 4 lake build...');
  runCapture('node', ['scripts/verify-lean.mjs']);
  const leanDir = path.join(repoRoot, 'verification/lean/AiRulesSync');
  const leanByFile = {};
  let totalTheorems = 0;
  let sorryCount = 0;
  for (const f of fs.readdirSync(leanDir).filter(x => x.endsWith('.lean')).sort()) {
    const text = fs.readFileSync(path.join(leanDir, f), 'utf8');
    const thms = [...text.matchAll(/^theorem\s+([A-Za-z0-9_']+)/gm)].map(m => m[1]);
    if (thms.length > 0) {
      leanByFile[f] = thms.length;
      totalTheorems += thms.length;
    }
    sorryCount += [...text.matchAll(/\bsorry\b/g)].length;
  }
  if (sorryCount > 0) throw new Error('Found ' + sorryCount + ' sorry in Lean proofs!');

  const toolsSpec = JSON.parse(fs.readFileSync(path.join(repoRoot, 'spec/tools.json'), 'utf8'));
  const toolCount = toolsSpec.tools.length;
  const adapterCount = toolsSpec.tools.reduce((sum, t) => sum + t.adapters.length, 0);

  const traceStats = {};
  for (const spec of ['SyncEngine', 'DotfileAnySync']) {
    const tp = path.join(repoRoot, 'verification/traces/' + spec + '.traces.json');
    if (fs.existsSync(tp)) {
      const c = JSON.parse(fs.readFileSync(tp, 'utf8'));
      traceStats[spec] = {
        traces: c.numTraces,
        states: c.traces.reduce((acc, t) => acc + t.steps.length, 0),
        seed: c.seed,
      };
    }
  }

  const toolchain = fs.readFileSync(path.join(repoRoot, 'verification/lean/lean-toolchain'), 'utf8').trim();
  const leanVersion = toolchain.includes(':') ? toolchain.split(':')[1] : toolchain;

  const results = {
    schemaVersion: 1,
    inputHashes: computeVerificationInputHashes(),
    vitest: { files: vitestFiles, tests: vitestTests },
    fuzz: { suites: fuzzSuites, tests: fuzzTests },
    tla: tlaSpecs,
    lean: { version: leanVersion, theorems: totalTheorems, sorry: sorryCount, byFile: leanByFile },
    traces: traceStats,
    adapters: { tools: toolCount, adapters: adapterCount },
  };

  fs.writeFileSync(path.join(repoRoot, 'verification/results.json'), JSON.stringify(results, null, 2) + '\n', 'utf8');
  console.log('Wrote verification/results.json (' + vitestFiles + ' files / ' + vitestTests + ' tests, ' + totalTheorems + ' Lean theorems, ' + toolCount + ' tools / ' + adapterCount + ' adapters).');
}
