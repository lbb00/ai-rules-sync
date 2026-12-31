#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const leanDir = path.join(repoRoot, 'verification', 'lean');

function resolveLake() {
  const onPath = spawnSync('lake', ['--version'], { stdio: 'ignore' });
  if (!onPath.error && onPath.status === 0) return 'lake';

  const elanLake = path.join(os.homedir(), '.elan', 'bin', process.platform === 'win32' ? 'lake.exe' : 'lake');
  if (fs.existsSync(elanLake)) return elanLake;
  return null;
}

const lakeBin = resolveLake();
if (!lakeBin) {
  console.error('Error: Could not find Lean 4 `lake` binary on PATH or in ~/.elan/bin.');
  console.error('Install Lean 4 via elan:');
  console.error('  curl https://elan.lean-lang.org/elan-init.sh -sSf | sh');
  process.exit(1);
}

console.log(`Using lake: ${lakeBin}`);
const res = spawnSync(lakeBin, ['build'], { cwd: leanDir, stdio: 'inherit' });
process.exit(res.status ?? 1);
