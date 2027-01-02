#!/usr/bin/env node
/**
 * A3: Deterministic TLA+ trace corpus generator & staleness checker.
 *
 * Runs TLC in seeded simulation mode (-workers 1 -seed 20261231 -depth 20 -simulate num=12)
 * on SyncEngine.tla and DotfileAnySync.tla, parses states + action labels into canonical JSON
 * under verification/traces/*.traces.json.
 *
 * Usage:
 *   node scripts/gen-tla-traces.mjs          # generate/refresh verification/traces/*.traces.json
 *   node scripts/gen-tla-traces.mjs --check  # verify committed traces match current specs
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const tracesDir = path.join(repoRoot, 'verification', 'traces');
const checkMode = process.argv.includes('--check');

const SEED = 20261231;
const DEPTH = 20;
const NUM_TRACES = 12;

function resolveTlaJar() {
  const candidates = [
    process.env.TLA2TOOLS_JAR,
    path.join(repoRoot, 'tools', 'tla2tools.jar'),
    path.join(os.homedir(), '.tla', 'tla2tools.jar'),
    '/workspace/tools/tla2tools.jar',
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

/** Parse a TLA+ record/function literal like [t1 |-> [kind |-> "Link", src |-> "src1"], t2 |-> ...] */
function parseTlaValue(raw) {
  const s = raw.trim();
  if (s === 'TRUE') return true;
  if (s === 'FALSE') return false;
  if (s.startsWith('"') && s.endsWith('"')) return s.slice(1, -1);
  if (s.startsWith('{') && s.endsWith('}')) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    return splitTopLevel(inner, ',').map(parseTlaValue).sort();
  }
  if (s.startsWith('[') && s.endsWith(']')) {
    const inner = s.slice(1, -1).trim();
    const out = {};
    for (const part of splitTopLevel(inner, ',')) {
      const idx = part.indexOf('|->');
      if (idx === -1) continue;
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 3).trim();
      out[k] = parseTlaValue(v);
    }
    const sorted = {};
    for (const k of Object.keys(out).sort()) sorted[k] = out[k];
    return sorted;
  }
  return s;
}

function splitTopLevel(str, sep) {
  const parts = [];
  let depth = 0;
  let inStr = false;
  let start = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '"' && str[i - 1] !== '\\') inStr = !inStr;
    if (inStr) continue;
    if (ch === '[' || ch === '{' || ch === '(') depth++;
    else if (ch === ']' || ch === '}' || ch === ')') depth--;
    else if (ch === sep && depth === 0) {
      parts.push(str.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(str.slice(start));
  return parts.map(p => p.trim()).filter(Boolean);
}

function parseTraceFile(filePath, wantedVars) {
  const text = fs.readFileSync(filePath, 'utf8');
  const blocks = text.split(/(?=\\\*\s*<)/).filter(b => b.includes('STATE_'));
  const steps = [];

  for (const block of blocks) {
    const actMatch = block.match(/\\\*\s*<([A-Za-z0-9_]+)(?:\(([^)]*)\))?\s+line/);
    const stateMatch = block.match(/STATE_(\d+)\s*==/);
    if (!actMatch || !stateMatch) continue;

    const action = actMatch[1];
    const args = actMatch[2]
      ? splitTopLevel(actMatch[2], ',').map(parseTlaValue)
      : [];

    const body = block.slice(block.indexOf('==') + 2);
    const varChunks = body.split(/\n\/\\\s+/).map(c => c.replace(/^\/\\\s+/, '').trim()).filter(Boolean);
    const state = {
      stateNum: Number(stateMatch[1]),
      action,
      args,
    };

    for (const chunk of varChunks) {
      const eqIdx = chunk.indexOf('=');
      if (eqIdx === -1) continue;
      const name = chunk.slice(0, eqIdx).trim();
      if (!wantedVars.includes(name)) continue;
      const valRaw = chunk.slice(eqIdx + 1).replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
      state[name] = parseTlaValue(valRaw);
    }

    steps.push(state);
  }
  return steps;
}

function generateForSpec(jarPath, specName, wantedVars) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `ais-tla-traces-${specName}-`));
  const prefix = path.join(tmpDir, 'trace');
  try {
    const res = spawnSync(
      'java',
      [
        '-XX:+UseParallelGC',
        '-cp',
        jarPath,
        'tlc2.TLC',
        '-workers',
        '1',
        '-deadlock',
        '-cleanup',
        '-seed',
        String(SEED),
        '-depth',
        String(DEPTH),
        '-simulate',
        `file=${prefix},num=${NUM_TRACES}`,
        '-config',
        `verification/tla/${specName}.cfg`,
        `verification/tla/${specName}.tla`,
      ],
      { cwd: repoRoot, encoding: 'utf8' }
    );
    if (res.status !== 0) {
      console.error(res.stdout, res.stderr);
      throw new Error(`TLC simulation failed for ${specName} (exit ${res.status})`);
    }

    const files = fs.readdirSync(tmpDir)
      .filter(f => f.startsWith('trace_0_'))
      .sort((a, b) => Number(a.split('_').pop()) - Number(b.split('_').pop()));

    const traces = files.map((f, idx) => ({
      id: idx,
      steps: parseTraceFile(path.join(tmpDir, f), wantedVars),
    }));

    return {
      spec: specName,
      seed: SEED,
      depth: DEPTH,
      numTraces: traces.length,
      traces,
    };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

const jarPath = resolveTlaJar();
if (!jarPath) {
  console.error('Error: Could not locate tla2tools.jar for TLA+ trace generation.');
  process.exit(1);
}

const specs = [
  { name: 'SyncEngine', vars: ['phase', 'fs', 'manifest', 'rolledBack'] },
  { name: 'DotfileAnySync', vars: ['phase', 'fs', 'manifest', 'sourceStore', 'backupStore', 'rolledBack'] },
];

fs.mkdirSync(tracesDir, { recursive: true });
const diffs = [];

for (const spec of specs) {
  const generated = generateForSpec(jarPath, spec.name, spec.vars);
  const outPath = path.join(tracesDir, `${spec.name}.traces.json`);
  const jsonText = JSON.stringify(generated, null, 2) + '\n';

  if (checkMode) {
    if (!fs.existsSync(outPath)) {
      diffs.push(`Missing trace corpus: ${path.relative(repoRoot, outPath)}`);
      continue;
    }
    const existing = fs.readFileSync(outPath, 'utf8');
    if (existing !== jsonText) {
      diffs.push(`Trace corpus out of date for ${spec.name}.tla — run: npm run verify:traces:gen`);
    }
  } else {
    fs.writeFileSync(outPath, jsonText, 'utf8');
    const totalSteps = generated.traces.reduce((acc, t) => acc + t.steps.length, 0);
    console.log(`Generated ${path.relative(repoRoot, outPath)} (${generated.numTraces} traces, ${totalSteps} total states).`);
  }
}

if (checkMode) {
  if (diffs.length > 0) {
    console.error('[DRIFT DETECTED] TLA+ trace corpus mismatch:');
    for (const d of diffs) console.error('  -', d);
    process.exit(1);
  }
  console.log('TLA+ trace corpus OK (matches current SyncEngine.tla and DotfileAnySync.tla specs).');
}
