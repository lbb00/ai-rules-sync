#!/usr/bin/env node
/**
 * Delegated to scripts/spec-gen.mjs — spec/tools.json is the single source of truth
 * for both src/generated/tools-protocol.generated.ts and all tool matrices/pages.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const res = spawnSync(process.execPath, [path.join(__dirname, 'spec-gen.mjs'), ...process.argv.slice(2)], {
  stdio: 'inherit',
});
process.exit(res.status ?? 1);
