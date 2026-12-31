#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function resolveTlaJar() {
  const candidates = [
    process.env.TLA2TOOLS_JAR,
    path.join(repoRoot, 'tools', 'tla2tools.jar'),
    path.join(os.homedir(), '.tla', 'tla2tools.jar'),
    '/workspace/tools/tla2tools.jar',
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

const javaCheck = spawnSync('java', ['-version'], { stdio: 'ignore' });
if (javaCheck.error || javaCheck.status !== 0) {
  console.error('Error: Java (JDK 11+) is required to run TLA+ / TLC model checking.');
  console.error('Install Java and ensure `java` is on your PATH.');
  process.exit(1);
}

const jarPath = resolveTlaJar();
if (!jarPath) {
  console.error('Error: Could not locate tla2tools.jar.');
  console.error('Searched: $TLA2TOOLS_JAR, ./tools/tla2tools.jar, ~/.tla/tla2tools.jar, /workspace/tools/tla2tools.jar');
  console.error('Install it with:');
  console.error('  mkdir -p ~/.tla && curl -fsSL -o ~/.tla/tla2tools.jar https://github.com/tlaplus/tlaplus/releases/latest/download/tla2tools.jar');
  console.error('Or set TLA2TOOLS_JAR=/path/to/tla2tools.jar.');
  process.exit(1);
}

const specs = [
  { cfg: 'verification/tla/SyncEngine.cfg', tla: 'verification/tla/SyncEngine.tla' },
  { cfg: 'verification/tla/DotfileAnySync.cfg', tla: 'verification/tla/DotfileAnySync.tla' },
];

console.log(`Using tla2tools.jar: ${jarPath}`);
for (const spec of specs) {
  console.log(`
=== Running TLC on ${spec.tla} ===`);
  const res = spawnSync(
    'java',
    [
      '-XX:+UseParallelGC',
      '-cp',
      jarPath,
      'tlc2.TLC',
      '-workers',
      'auto',
      '-deadlock',
      '-cleanup',
      '-config',
      spec.cfg,
      spec.tla,
    ],
    { cwd: repoRoot, stdio: 'inherit' }
  );
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}
