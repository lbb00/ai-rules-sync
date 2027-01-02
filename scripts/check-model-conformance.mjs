#!/usr/bin/env node
/**
 * A1: Mechanical conformance checker between TypeScript single-source-of-truth
 * (src/verification-contract.ts, src/dotany/types.ts, src/dotany/target-safety.ts, src/errors.ts)
 * and formal models (verification/tla/*.tla, verification/lean/AiRulesSync/*.lean).
 *
 * Exits 0 on full agreement, 1 with clear AI-readable diagnostics on any drift.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function readText(relPath) {
  return fs.readFileSync(path.join(repoRoot, relPath), 'utf8');
}

function parseTsSource(relPath) {
  return ts.createSourceFile(relPath, readText(relPath), ts.ScriptTarget.ES2022, true);
}

/** Extract string array literal values for `export const NAME = [...] as const;` */
function extractTsStringArray(sf, varName) {
  let found = null;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === varName && node.initializer) {
      let expr = node.initializer;
      if (ts.isAsExpression(expr)) expr = expr.expression;
      if (ts.isArrayLiteralExpression(expr)) {
        found = expr.elements
          .filter(ts.isStringLiteral)
          .map(el => el.text);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
  return found;
}

/** Extract string literal union members for `export type NAME = 'a' | 'b';` */
function extractTsStringUnion(sf, typeName) {
  let found = null;
  function visit(node) {
    if (ts.isTypeAliasDeclaration(node) && node.name.text === typeName && ts.isUnionTypeNode(node.type)) {
      found = node.type.types
        .filter(t => ts.isLiteralTypeNode(t) && ts.isStringLiteral(t.literal))
        .map(t => t.literal.text);
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
  return found;
}

/** Extract `kind` string literals from discriminated union `export type NAME = { kind: 'a' } | ...` */
function extractTsDiscriminatedKinds(sf, typeName) {
  let found = null;
  function visit(node) {
    if (ts.isTypeAliasDeclaration(node) && node.name.text === typeName && ts.isUnionTypeNode(node.type)) {
      found = [];
      for (const member of node.type.types) {
        if (ts.isTypeLiteralNode(member)) {
          for (const prop of member.members) {
            if (
              ts.isPropertySignature(prop) &&
              ts.isIdentifier(prop.name) &&
              prop.name.text === 'kind' &&
              prop.type &&
              ts.isLiteralTypeNode(prop.type) &&
              ts.isStringLiteral(prop.type.literal)
            ) {
              found.push(prop.type.literal.text);
            }
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
  return found;
}

/** Extract TLA+ set of quoted strings: `Name == {"a", "b"}` */
function extractTlaStringSet(tlaText, defName) {
  const re = new RegExp(`^${defName}\\s*==\\s*\\{([^}]+)\\}`, 'm');
  const m = tlaText.match(re);
  if (!m) return null;
  return [...m[1].matchAll(/"([^"]+)"/g)].map(x => x[1]);
}

/** Extract TLA+ SlotStates kinds from DotfileAnySync.tla */
function extractTlaDotfileSlotKinds(tlaText) {
  const kinds = [];
  for (const m of tlaText.matchAll(/kind\s*\|->\s*"([^"]+)"/g)) {
    if (!kinds.includes(m[1])) kinds.push(m[1]);
  }
  return kinds;
}

/** Extract Lean inductive constructors */
function extractLeanInductiveConstructors(leanText, inductiveName) {
  const re = new RegExp(`inductive\\s+${inductiveName}\\b[\\s\\S]*?where([\\s\\S]*?)(?:\\n\\s*deriving|\\n\\n)`);
  const m = leanText.match(re);
  if (!m) return null;
  return [...m[1].matchAll(/^\s*\|\s*([A-Za-z_][A-Za-z0-9_]*)/gm)].map(x => x[1]);
}

const errors = [];
const checks = [];

function assertEqualArrays(label, expected, actual, { ordered = true } = {}) {
  checks.push(label);
  if (!expected || !actual) {
    errors.push({ label, reason: 'Failed to parse one side', expected, actual });
    return;
  }
  const a = ordered ? expected : [...expected].sort();
  const b = ordered ? actual : [...actual].sort();
  if (JSON.stringify(a) !== JSON.stringify(b)) {
    errors.push({ label, expected: a, actual: b });
  }
}

const contractSf = parseTsSource('src/verification-contract.ts');
const typesSf = parseTsSource('src/dotany/types.ts');
const managerSf = parseTsSource('src/dotany/target-safety.ts');
const errorsSf = parseTsSource('src/errors.ts');
const syncTla = readText('verification/tla/SyncEngine.tla');
const dotTla = readText('verification/tla/DotfileAnySync.tla');
const cfgLean = readText('verification/lean/AiRulesSync/ConfigMerge.lean');
const dotLean = readText('verification/lean/AiRulesSync/DotfileAny.lean');

// 1. LinkMode & EffectiveLinkMode across TS contract, types.ts, errors.ts
const contractLinkModes = extractTsStringArray(contractSf, 'LINK_MODES');
const typesLinkModes = extractTsStringUnion(typesSf, 'LinkMode');
const cliLinkModes = extractTsStringArray(errorsSf, 'LINK_MODE_VALUES');
assertEqualArrays('LinkMode: verification-contract.ts == dotany/types.ts', contractLinkModes, typesLinkModes);
assertEqualArrays('LinkMode: verification-contract.ts == errors.ts', contractLinkModes, cliLinkModes);

const contractEffModes = extractTsStringArray(contractSf, 'EFFECTIVE_LINK_MODES');
const typesEffModes = extractTsStringUnion(typesSf, 'EffectiveLinkMode');
assertEqualArrays('EffectiveLinkMode: verification-contract.ts == dotany/types.ts', contractEffModes, typesEffModes);

// 2. TargetClassification kinds: verification-contract.ts == dotany/target-safety.ts
const contractClassifications = extractTsStringArray(contractSf, 'TARGET_CLASSIFICATIONS');
const managerClassifications = extractTsDiscriminatedKinds(managerSf, 'TargetClassification');
assertEqualArrays('TargetClassification: verification-contract.ts == dotany/target-safety.ts', contractClassifications, managerClassifications);

// 3. TLA+ Phases: verification-contract.ts == SyncEngine.tla & DotfileAnySync.tla
assertEqualArrays(
  'TLA SyncEngine Phases: verification-contract.ts == SyncEngine.tla',
  extractTsStringArray(contractSf, 'TLA_SYNC_ENGINE_PHASES'),
  extractTlaStringSet(syncTla, 'Phases'),
  { ordered: false }
);
assertEqualArrays(
  'TLA DotfileAnySync Phases: verification-contract.ts == DotfileAnySync.tla',
  extractTsStringArray(contractSf, 'TLA_DOTFILE_ANY_PHASES'),
  extractTlaStringSet(dotTla, 'Phases'),
  { ordered: false }
);

// 4. TLA+ DotfileAnySync Slot kinds: verification-contract.ts == DotfileAnySync.tla
assertEqualArrays(
  'TLA DotfileAnySync Slot kinds: verification-contract.ts == DotfileAnySync.tla',
  extractTsStringArray(contractSf, 'TLA_DOTFILE_ANY_SLOT_KINDS'),
  extractTlaDotfileSlotKinds(dotTla),
  { ordered: false }
);

// 5. Lean HardlinkClass constructors: verification-contract.ts == DotfileAny.lean
assertEqualArrays(
  'Lean HardlinkClass: verification-contract.ts == DotfileAny.lean',
  extractTsStringArray(contractSf, 'LEAN_HARDLINK_CLASSES'),
  extractLeanInductiveConstructors(dotLean, 'HardlinkClass')
);

// 6. Lean mergeThreeLayer precedence order matches MERGE_PRECEDENCE_ORDER (local > project > user)
checks.push('Lean ConfigMerge.lean mergeThreeLayer precedence == MERGE_PRECEDENCE_ORDER');
const mergeOrder = extractTsStringArray(contractSf, 'MERGE_PRECEDENCE_ORDER');
const leanMergeMatch = cfgLean.match(/def\s+mergeThreeLayer[\s\S]*?:=\s*\n\s*mergeLayer\s*\(mergeLayer\s+user\s+project\)\s+local_/);
if (JSON.stringify(mergeOrder) !== JSON.stringify(['local', 'project', 'user']) || !leanMergeMatch) {
  errors.push({
    label: 'Lean mergeThreeLayer precedence order',
    expected: ['local', 'project', 'user'],
    actual: { mergeOrder, leanHasExpectedDef: Boolean(leanMergeMatch) },
  });
}

// 7. Lean resolveSourceDir 4-tier precedence matches SOURCE_DIR_PRECEDENCE_ORDER (override > explicit > wildcard > default)
checks.push('Lean ConfigMerge.lean resolveSourceDir precedence == SOURCE_DIR_PRECEDENCE_ORDER');
const srcDirOrder = extractTsStringArray(contractSf, 'SOURCE_DIR_PRECEDENCE_ORDER');
const leanSrcDirMatch = cfgLean.match(/def\s+resolveSourceDir[\s\S]*?match\s+overrideDir[\s\S]*?match\s+explicitDir[\s\S]*?match\s+wildcardDir/);
if (JSON.stringify(srcDirOrder) !== JSON.stringify(['override', 'explicit', 'wildcard', 'default']) || !leanSrcDirMatch) {
  errors.push({
    label: 'Lean resolveSourceDir precedence order',
    expected: ['override', 'explicit', 'wildcard', 'default'],
    actual: { srcDirOrder, leanHasExpectedDef: Boolean(leanSrcDirMatch) },
  });
}

if (errors.length > 0) {
  console.error(`[DRIFT DETECTED] Model-to-code conformance check failed (${errors.length} mismatch(es)):`);
  console.error(JSON.stringify(errors, null, 2));
  process.exit(1);
}

console.log(`Model-to-code conformance OK (${checks.length} checks passed).`);
