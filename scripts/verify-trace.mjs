#!/usr/bin/env node
/**
 * A2: Traceability manifest & TS function-body AST hash checker.
 *
 * Ensures:
 *  - Every TLA+ invariant in verification/tla/*.cfg is listed in verification/traceability.json (and vice versa).
 *  - Every Lean 4 theorem in verification/lean/AiRulesSync/*.lean is listed in verification/traceability.json (and vice versa).
 *  - Every referenced TS file + symbol and vitest test file exists.
 *  - Every referenced TS symbol's comment-stripped, whitespace-normalized AST body hash matches traceability.json.
 *
 * Usage:
 *   node scripts/verify-trace.mjs            # verify (exits 1 on any drift)
 *   node scripts/verify-trace.mjs --update   # recompute body hashes & sort A-Z
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const manifestPath = path.join(repoRoot, 'verification', 'traceability.json');
const updateMode = process.argv.includes('--update');

const sfCache = new Map();
function getSourceFile(relPath) {
  if (!sfCache.has(relPath)) {
    const abs = path.join(repoRoot, relPath);
    if (!fs.existsSync(abs)) return null;
    const text = fs.readFileSync(abs, 'utf8');
    sfCache.set(relPath, ts.createSourceFile(relPath, text, ts.ScriptTarget.ES2022, true));
  }
  return sfCache.get(relPath);
}

/**
 * Extract normalized AST source of a TS symbol (supports "funcName" or "ClassName.methodName").
 * Strips comments and collapses whitespace so formatting-only edits don't cause noise,
 * while any semantic/logic edit immediately changes the hash.
 */
function hashTsSymbol(relPath, symbolName) {
  const sf = getSourceFile(relPath);
  if (!sf) return { ok: false, error: `TS file not found: ${relPath}` };

  const [primary, member] = symbolName.split('.');
  let targetNode = null;

  function visit(node) {
    if (targetNode) return;
    if (!member) {
      if (ts.isFunctionDeclaration(node) && node.name?.text === primary) {
        targetNode = node;
      } else if (ts.isClassDeclaration(node) && node.name?.text === primary) {
        targetNode = node;
      } else if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === primary) {
        targetNode = node;
      }
    } else if (ts.isClassDeclaration(node) && node.name?.text === primary) {
      for (const m of node.members) {
        if (
          (ts.isMethodDeclaration(m) || ts.isPropertyDeclaration(m) || ts.isGetAccessorDeclaration(m)) &&
          m.name &&
          ts.isIdentifier(m.name) &&
          m.name.text === member
        ) {
          targetNode = m;
          break;
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);

  if (!targetNode) {
    return { ok: false, error: `Symbol "${symbolName}" not found in ${relPath}` };
  }

  const printer = ts.createPrinter({ removeComments: true });
  const printed = printer.printNode(ts.EmitHint.Unspecified, targetNode, sf);
  const normalized = printed.replace(/\s+/g, ' ').trim();
  const hash = crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 16);
  return { ok: true, hash };
}

function parseTlaCfgInvariants(relCfgPath) {
  const text = fs.readFileSync(path.join(repoRoot, relCfgPath), 'utf8');
  const m = text.match(/INVARIANTS\s*([\s\S]*?)$/);
  if (!m) return [];
  return m[1]
    .split('\n')
    .map(l => l.replace(/\\\*.*$/, '').trim())
    .filter(Boolean);
}

function parseLeanTheorems(relLeanPath) {
  const text = fs.readFileSync(path.join(repoRoot, relLeanPath), 'utf8');
  return [...text.matchAll(/^theorem\s+([A-Za-z0-9_']+)/gm)].map(m => m[1]);
}

function sortKeysAZ(obj) {
  const out = {};
  for (const k of Object.keys(obj).sort((a, b) => a.localeCompare(b))) {
    out[k] = obj[k];
  }
  return out;
}

if (!fs.existsSync(manifestPath)) {
  console.error(`Error: Traceability manifest not found at ${manifestPath}`);
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const errors = [];

// 1. Collect all actual TLA invariants from *.cfg
const actualTlaInvariants = new Set();
for (const spec of ['SyncEngine', 'DotfileAnySync']) {
  const invs = parseTlaCfgInvariants(`verification/tla/${spec}.cfg`);
  for (const inv of invs) actualTlaInvariants.add(`${spec}.${inv}`);
}

const manifestTlaInvs = manifest.tlaInvariants ?? {};
for (const key of actualTlaInvariants) {
  if (!manifestTlaInvs[key]) {
    errors.push({ type: 'MISSING_TLA_INVARIANT', key, message: `TLA+ invariant "${key}" is in .cfg but missing from verification/traceability.json` });
  }
}
for (const key of Object.keys(manifestTlaInvs)) {
  if (!actualTlaInvariants.has(key)) {
    errors.push({ type: 'STALE_TLA_INVARIANT', key, message: `TLA+ invariant "${key}" is in traceability.json but not in .cfg` });
  }
}

// 2. Collect all actual Lean theorems
const leanDir = path.join(repoRoot, 'verification', 'lean', 'AiRulesSync');
const actualLeanTheorems = new Set();
for (const file of fs.readdirSync(leanDir).filter(f => f.endsWith('.lean')).sort()) {
  const rel = `verification/lean/AiRulesSync/${file}`;
  for (const thm of parseLeanTheorems(rel)) {
    actualLeanTheorems.add(`${file.replace(/\.lean$/, '')}.${thm}`);
  }
}

const manifestLeanThms = manifest.leanTheorems ?? {};
for (const key of actualLeanTheorems) {
  if (!manifestLeanThms[key]) {
    errors.push({ type: 'MISSING_LEAN_THEOREM', key, message: `Lean theorem "${key}" is in .lean source but missing from verification/traceability.json` });
  }
}
for (const key of Object.keys(manifestLeanThms)) {
  if (!actualLeanTheorems.has(key)) {
    errors.push({ type: 'STALE_LEAN_THEOREM', key, message: `Lean theorem "${key}" is in traceability.json but not in .lean source` });
  }
}

// 3. Verify all TS symbols, body hashes, and test paths across tlaInvariants, tlaActions, leanTheorems
let symbolChecks = 0;
let updatedCount = 0;

for (const sectionName of ['tlaInvariants', 'tlaActions', 'leanTheorems']) {
  const section = manifest[sectionName] ?? {};
  for (const [entryKey, entry] of Object.entries(section)) {
    for (const testRel of entry.tests ?? []) {
      if (!fs.existsSync(path.join(repoRoot, testRel))) {
        errors.push({ type: 'MISSING_TEST', section: sectionName, entryKey, testRel });
      }
    }
    for (const sym of entry.tsSymbols ?? []) {
      symbolChecks++;
      const res = hashTsSymbol(sym.file, sym.symbol);
      if (!res.ok) {
        errors.push({ type: 'MISSING_TS_SYMBOL', section: sectionName, entryKey, file: sym.file, symbol: sym.symbol, message: res.error });
        continue;
      }
      if (updateMode) {
        if (sym.bodyHash !== res.hash) {
          sym.bodyHash = res.hash;
          updatedCount++;
        }
      } else if (sym.bodyHash !== res.hash) {
        errors.push({
          type: 'TS_BODY_HASH_DRIFT',
          section: sectionName,
          entryKey,
          file: sym.file,
          symbol: sym.symbol,
          recordedHash: sym.bodyHash,
          actualHash: res.hash,
          hint: `TS implementation of ${sym.file}#${sym.symbol} changed. Re-review ${entryKey} in the formal model, then run: npm run verify:trace -- --update`,
        });
      }
    }
  }
}

if (updateMode) {
  if (errors.length > 0) {
    console.error('[ERROR] Cannot --update traceability manifest while structural errors exist:');
    console.error(JSON.stringify(errors, null, 2));
    process.exit(1);
  }
  const sorted = {
    schemaVersion: manifest.schemaVersion ?? 1,
    tlaInvariants: sortKeysAZ(manifest.tlaInvariants ?? {}),
    tlaActions: sortKeysAZ(manifest.tlaActions ?? {}),
    leanTheorems: sortKeysAZ(manifest.leanTheorems ?? {}),
  };
  fs.writeFileSync(manifestPath, JSON.stringify(sorted, null, 2) + '\n', 'utf8');
  console.log(`Updated verification/traceability.json (${updatedCount} symbol hash(es) updated, ${symbolChecks} checked).`);
  process.exit(0);
}

if (errors.length > 0) {
  console.error(`[DRIFT DETECTED] Traceability check failed (${errors.length} issue(s)):`);
  console.error(JSON.stringify(errors, null, 2));
  process.exit(1);
}

console.log(
  `Traceability OK: ${actualTlaInvariants.size} TLA+ invariants, ${Object.keys(manifest.tlaActions ?? {}).length} TLA+ actions, ${actualLeanTheorems.size} Lean theorems, ${symbolChecks} TS symbol AST hashes verified.`
);
