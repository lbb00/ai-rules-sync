#!/usr/bin/env node
/**
 * Mechanical architecture boundary & cycle guard for ai-rules-sync.
 *
 * Enforces:
 *   1. Zero circular dependencies (Tarjan SCC) across all non-test src/ files.
 *   2. Strict downward layering:
 *        entry (src/index.ts) -> cli -> commands -> core/completion/plugin/dotany -> adapters -> infra
 *      - infra never imports adapters, core, commands, cli, or entry
 *      - adapters never import sync-engine.ts, commands, cli, or entry
 *      - dotany never imports adapters, commands, cli, or entry
 *      - core / completion / plugin never import commands, cli, or entry
 *      - commands never import cli or entry
 *      - cli never imports entry
 *   3. Single CLI exit boundary: process.exit() is allowed ONLY in src/index.ts.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const srcDir = path.join(repoRoot, 'src');

const INFRA_FILES = new Set([
  'src/invariants.ts',
  'src/action-plan.ts',
  'src/errors.ts',
  'src/runtime.ts',
  'src/utils.ts',
  'src/git.ts',
  'src/config-schema.ts',
  'src/logger.ts',
]);

const NO_CONSOLE_LAYERS = new Set(['generated', 'infra', 'adapters', 'dotany', 'plugin', 'plugins', 'core']);

function walkTs(dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === '__tests__') continue;
      out.push(...walkTs(full));
    } else if (ent.name.endsWith('.ts') && !ent.name.endsWith('.test.ts') && !ent.name.endsWith('.spec.ts')) {
      out.push(full);
    }
  }
  return out.sort();
}

function rel(file) {
  return path.relative(repoRoot, file).replace(/\\/g, '/');
}

function resolveRelative(fromFile, spec) {
  if (!spec.startsWith('.')) return null;
  const base = path.resolve(path.dirname(fromFile), spec.replace(/\.js$/, ''));
  for (const cand of [base + '.ts', path.join(base, 'index.ts')]) {
    if (fs.existsSync(cand)) return cand;
  }
  return null;
}

function layerOf(relPath) {
  if (relPath === 'src/index.ts') return 'entry';
  if (relPath.startsWith('src/generated/')) return 'generated';
  if (relPath.startsWith('src/cli/')) return 'cli';
  if (relPath.startsWith('src/commands/')) return 'commands';
  if (relPath.startsWith('src/adapters/')) return 'adapters';
  if (relPath.startsWith('src/dotany/')) return 'dotany';
  if (relPath.startsWith('src/plugin/')) return 'plugin';
  if (relPath.startsWith('src/plugins/')) return 'plugins';
  if (relPath.startsWith('src/completion')) return 'completion';
  if (INFRA_FILES.has(relPath)) return 'infra';
  return 'core';
}

const files = walkTs(srcDir);
const graph = new Map();
const processExitViolations = [];
const layerViolations = [];
const consoleViolations = [];

for (const file of files) {
  const fromRel = rel(file);
  const text = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.ES2022, true);
  const targets = new Set();
  graph.set(fromRel, targets);

  function addTarget(spec) {
    const target = resolveRelative(file, spec);
    if (target) targets.add(rel(target));
  }

  function visit(node) {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      addTarget(node.moduleSpecifier.text);
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      addTarget(node.moduleSpecifier.text);
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments.length === 1 &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      addTarget(node.arguments[0].text);
    }

    if (
      NO_CONSOLE_LAYERS.has(layerOf(fromRel)) &&
      ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'console'
    ) {
      const line = sf.getLineAndCharacterOfPosition(node.getStart()).line + 1;
      consoleViolations.push(`${fromRel}:${line} (console.${node.name.text} forbidden in ${layerOf(fromRel)} layer; use src/logger.ts)`);
    }

    if (
      fromRel !== 'src/index.ts' &&
      ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'process' &&
      node.name.text === 'exit'
    ) {
      const line = sf.getLineAndCharacterOfPosition(node.getStart()).line + 1;
      processExitViolations.push(`${fromRel}:${line}`);
    }

    ts.forEachChild(node, visit);
  }
  visit(sf);
}

// 1. Check forbidden layer transitions
for (const [from, targets] of graph.entries()) {
  const lf = layerOf(from);
  for (const to of targets) {
    const lt = layerOf(to);
    let forbidden = false;
    let reason = '';

    if (lt === 'entry') {
      forbidden = true;
      reason = 'nothing may import entrypoint src/index.ts';
    } else if (lf !== 'entry' && lf !== 'cli' && lt === 'cli') {
      forbidden = true;
      reason = `${lf} layer must not import cli layer`;
    } else if (lf === 'adapters' && (lt === 'commands' || lt === 'plugins' || to === 'src/sync-engine.ts')) {
      forbidden = true;
      reason = 'adapters must remain declarative and never import sync-engine or commands';
    } else if (lf === 'dotany' && (lt === 'adapters' || lt === 'commands' || lt === 'plugins')) {
      forbidden = true;
      reason = 'dotany must not depend on adapters or commands';
    } else if ((lf === 'core' || lf === 'completion' || lf === 'plugin' || lf === 'plugins') && lt === 'commands') {
      forbidden = true;
      reason = `${lf} layer must not import commands layer`;
    } else if (lf === 'generated' && lt !== 'generated') {
      forbidden = true;
      reason = 'generated protocol layer must remain pure data/validators with zero cross-layer imports';
    } else if (lf === 'infra' && (lt === 'adapters' || lt === 'commands' || lt === 'completion' || lt === 'plugin' || lt === 'plugins')) {
      forbidden = true;
      reason = 'infra layer must not import higher layers';
    }

    if (forbidden) {
      layerViolations.push(`${from} -> ${to} (${reason})`);
    }
  }
}

// 2. Tarjan SCC for circular dependencies
let index = 0;
const indexMap = new Map();
const lowlink = new Map();
const onStack = new Set();
const stack = [];
const cycles = [];

function strongconnect(v) {
  indexMap.set(v, index);
  lowlink.set(v, index);
  index++;
  stack.push(v);
  onStack.add(v);
  for (const w of graph.get(v) || []) {
    if (!indexMap.has(w)) {
      strongconnect(w);
      lowlink.set(v, Math.min(lowlink.get(v), lowlink.get(w)));
    } else if (onStack.has(w)) {
      lowlink.set(v, Math.min(lowlink.get(v), indexMap.get(w)));
    }
  }
  if (lowlink.get(v) === indexMap.get(v)) {
    const comp = [];
    let w;
    do {
      w = stack.pop();
      onStack.delete(w);
      comp.push(w);
    } while (w !== v);
    if (comp.length > 1) cycles.push(comp.sort());
  }
}

for (const v of graph.keys()) {
  if (!indexMap.has(v)) strongconnect(v);
}

const failures = [];
if (cycles.length > 0) {
  failures.push(`Circular dependencies (${cycles.length}):\n  ` + cycles.map(c => c.join(' <-> ')).join('\n  '));
}
if (layerViolations.length > 0) {
  failures.push(`Forbidden layer imports (${layerViolations.length}):\n  ` + layerViolations.sort().join('\n  '));
}
if (consoleViolations.length > 0) {
  failures.push(`Raw console.* in core/infra/adapters/dotany/plugin (${consoleViolations.length}):\n  ` + consoleViolations.sort().join('\n  '));
}
if (processExitViolations.length > 0) {
  failures.push(`process.exit outside src/index.ts (${processExitViolations.length}):\n  ` + processExitViolations.sort().join('\n  '));
}

if (failures.length > 0) {
  console.error('Architecture check FAILED:\n\n' + failures.join('\n\n'));
  process.exit(1);
}

console.log(`Architecture check OK (${files.length} files, 0 cycles, 0 layer violations, 0 core console.* calls, single exit boundary in src/index.ts).`);
