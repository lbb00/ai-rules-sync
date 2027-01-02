import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { assertInvariant } from '../verification-contract.js';

const REPO_ROOT = path.resolve(import.meta.dirname, '../..');

function runScript(scriptRel: string, args: string[] = []) {
  return spawnSync('node', [path.join(REPO_ROOT, scriptRel), ...args], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
}

describe('Drift guards automated self-tests', () => {
  it('A1: check-model-conformance.mjs passes on the current repo', () => {
    const res = runScript('scripts/check-model-conformance.mjs');
    expect(res.status, res.stderr || res.stdout).toBe(0);
    expect(res.stdout).toContain('Model-to-code conformance OK');
  });

  it('A2: verify-trace.mjs passes and traceability.json sections are strictly A-Z sorted', () => {
    const res = runScript('scripts/verify-trace.mjs');
    expect(res.status, res.stderr || res.stdout).toBe(0);
    expect(res.stdout).toContain('Traceability OK');

    const manifest = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, 'verification/traceability.json'), 'utf8')
    );
    for (const section of ['tlaInvariants', 'tlaActions', 'leanTheorems']) {
      const keys = Object.keys(manifest[section]);
      expect(keys).toEqual([...keys].sort((a, b) => a.localeCompare(b)));
    }
  });

  it('A5: assertInvariant throws when AIS_VERIFY_INVARIANTS=1 and is a no-op when unset', () => {
    const prev = process.env.AIS_VERIFY_INVARIANTS;
    try {
      delete process.env.AIS_VERIFY_INVARIANTS;
      expect(() => assertInvariant(false, 'TestInv', 'should not throw when disabled')).not.toThrow();

      process.env.AIS_VERIFY_INVARIANTS = '1';
      expect(() => assertInvariant(true, 'TestInv', 'ok')).not.toThrow();
      expect(() => assertInvariant(false, 'TestInv', 'broken state')).toThrow(/[AIS_INVARIANT:TestInv]/);
    } finally {
      if (prev === undefined) delete process.env.AIS_VERIFY_INVARIANTS;
      else process.env.AIS_VERIFY_INVARIANTS = prev;
    }
  });

  it('B3+B4: check-docs-examples.mjs passes on all docs', () => {
    const res = runScript('scripts/check-docs-examples.mjs');
    expect(res.status, res.stderr || res.stdout).toBe(0);
    expect(res.stdout).toContain('Docs examples & links OK');
  });
});
