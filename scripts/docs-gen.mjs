#!/usr/bin/env node
/**
 * Renders verification/results.json-driven statistics blocks into docs and READMEs.
 * Protocol-driven code & doc blocks (tools, config, CLI, plugin API) are owned by scripts/spec-gen.mjs.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeVerificationInputHashes } from './verify-all.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const checkMode = process.argv.includes('--check');
const B = String.fromCharCode(96);
const fmtNum = n => Number(n).toLocaleString('en-US');

const resultsPath = path.join(repoRoot, 'verification/results.json');
if (!fs.existsSync(resultsPath)) {
  console.error('[DRIFT DETECTED] verification/results.json is missing. Run: npm run verify:all');
  process.exit(1);
}
const results = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));
const liveHashes = computeVerificationInputHashes();
const staleKeys = Object.keys(liveHashes).filter(k => results.inputHashes?.[k] !== liveHashes[k]);
if (staleKeys.length > 0) {
  console.error('[DRIFT DETECTED] verification/results.json is stale for: ' + staleKeys.join(', ') + '.');
  console.error('Re-run: npm run verify:all && npm run docs:gen');
  process.exit(1);
}

const syncStates = fmtNum(results.tla.SyncEngine.states);
const syncDistinct = fmtNum(results.tla.SyncEngine.distinctStates);
const syncInvs = results.tla.SyncEngine.invariants;
const dotStates = fmtNum(results.tla.DotfileAnySync.states);
const dotDistinct = fmtNum(results.tla.DotfileAnySync.distinctStates);
const dotInvs = results.tla.DotfileAnySync.invariants;

const verificationSummaryEn = [
  '| Layer | Location | Result |',
  '|---|---|---|',
  '| Property-based & stateful fuzzing (' + B + 'fast-check' + B + ' + Vitest) | [' + B + 'src/__tests__/fuzz/' + B + '](./src/__tests__/fuzz) | ' + results.fuzz.suites + ' fuzz suites (' + results.fuzz.tests + ' tests); ' + results.vitest.files + ' Vitest files / ' + results.vitest.tests + ' tests total |',
  '| TLA+ / TLC model checking | [' + B + 'SyncEngine.tla' + B + '](./verification/tla/SyncEngine.tla) & [' + B + 'DotfileAnySync.tla' + B + '](./verification/tla/DotfileAnySync.tla) | ' + B + 'SyncEngine' + B + ': ' + syncStates + ' states (' + syncDistinct + ' distinct), ' + syncInvs + ' invariants; ' + B + 'DotfileAnySync' + B + ': ' + dotStates + ' states (' + dotDistinct + ' distinct), ' + dotInvs + ' invariants — 0 violations |',
  '| Lean 4 machine-checked proofs | [' + B + 'verification/lean/' + B + '](./verification/lean) | ' + results.lean.theorems + ' theorems, ' + results.lean.sorry + ' ' + B + 'sorry' + B + ' (Lean ' + results.lean.version + ') |',
  '| First-party adapter source audit | [' + B + 'verification/tool-source-audit.md' + B + '](./verification/tool-source-audit.md) | ' + results.adapters.tools + ' tools / ' + results.adapters.adapters + ' adapters checked against tool source, packages, or official docs |',
].join('\n');

const verificationSummaryZh = [
  '| 层次 | 位置 | 结果 |',
  '|---|---|---|',
  '| 属性测试与有状态模糊测试（' + B + 'fast-check' + B + ' + Vitest） | [' + B + 'src/__tests__/fuzz/' + B + '](./src/__tests__/fuzz) | ' + results.fuzz.suites + ' 套模糊测试（' + results.fuzz.tests + ' 项）；全仓 ' + results.vitest.files + ' 个 Vitest 文件 / ' + results.vitest.tests + ' 项测试 |',
  '| TLA+ / TLC 模型检测 | [' + B + 'SyncEngine.tla' + B + '](./verification/tla/SyncEngine.tla) 与 [' + B + 'DotfileAnySync.tla' + B + '](./verification/tla/DotfileAnySync.tla) | ' + B + 'SyncEngine' + B + '：' + syncStates + ' 状态（' + syncDistinct + ' 唯一），' + syncInvs + ' 项不变式；' + B + 'DotfileAnySync' + B + '：' + dotStates + ' 状态（' + dotDistinct + ' 唯一），' + dotInvs + ' 项不变式，均 0 违例 |',
  '| Lean 4 机器检查证明 | [' + B + 'verification/lean/' + B + '](./verification/lean) | ' + results.lean.theorems + ' 条定理，' + results.lean.sorry + ' 个 ' + B + 'sorry' + B + '（Lean ' + results.lean.version + '） |',
  '| 适配器一手源码核验 | [' + B + 'verification/tool-source-audit.md' + B + '](./verification/tool-source-audit.md) | ' + results.adapters.tools + ' 个工具 / ' + results.adapters.adapters + ' 个适配器，对照工具源码、安装包或官方文档核验 |',
].join('\n');

const tlaStatsEn = [
  'Two specifications are exhaustively checked by TLC with **0 invariant violations**:',
  '',
  '- **' + B + 'SyncEngine.tla' + B + '** (3 slots, 2 sources): **' + syncStates + ' states (' + syncDistinct + ' distinct)**, ' + syncInvs + ' invariants.',
  '- **' + B + 'DotfileAnySync.tla' + B + '** (2 slots, 2 sources, symlink / junction / hardlink / copy + atomic import rollback): **' + dotStates + ' states (' + dotDistinct + ' distinct)**, ' + dotInvs + ' invariants.',
].join('\n');

const tlaStatsZh = [
  '以下两份规范已由 TLC 穷举检测，均达到 **0 不变式违例**：',
  '',
  '- **' + B + 'SyncEngine.tla' + B + '**（3 槽位、2 源）：**' + syncStates + ' 个状态（去重后 ' + syncDistinct + ' 个）**，' + syncInvs + ' 项不变式。',
  '- **' + B + 'DotfileAnySync.tla' + B + '**（2 槽位、2 源，覆盖 symlink / junction / hardlink / copy 与原子 import 回滚）：**' + dotStates + ' 个状态（去重后 ' + dotDistinct + ' 个）**，' + dotInvs + ' 项不变式。',
].join('\n');

const leanStatsEn = 'Currently **' + results.lean.theorems + ' machine-checked theorems**, **' + results.lean.sorry + ' ' + B + 'sorry' + B + '** (Lean ' + results.lean.version + '), verified by ' + B + 'npm run verify:lean' + B + '.';
const leanStatsZh = '当前共 **' + results.lean.theorems + ' 条机器检查定理**、**' + results.lean.sorry + ' 个 ' + B + 'sorry' + B + '**（Lean ' + results.lean.version + '），由 ' + B + 'npm run verify:lean' + B + ' 验证。';

const vitestStatsEn = 'Full suite: **' + results.vitest.files + ' test files / ' + results.vitest.tests + ' tests** (including **' + results.fuzz.suites + ' fuzz suites / ' + results.fuzz.tests + ' fuzz tests**), verified with ' + B + 'AIS_VERIFY_INVARIANTS=1' + B + '.';
const vitestStatsZh = '完整测试套件：**' + results.vitest.files + ' 个测试文件 / ' + results.vitest.tests + ' 项测试**（含 **' + results.fuzz.suites + ' 套模糊测试 / ' + results.fuzz.tests + ' 项模糊测试**），在 ' + B + 'AIS_VERIFY_INVARIANTS=1' + B + ' 下全部通过。';

const BLOCKS = {
  VERIFICATION_SUMMARY_EN: verificationSummaryEn,
  VERIFICATION_SUMMARY_ZH: verificationSummaryZh,
  TLA_STATS_EN: tlaStatsEn,
  TLA_STATS_ZH: tlaStatsZh,
  LEAN_STATS_EN: leanStatsEn,
  LEAN_STATS_ZH: leanStatsZh,
  VITEST_STATS_EN: vitestStatsEn,
  VITEST_STATS_ZH: vitestStatsZh,
};

const TARGET_FILES = [
  'README.md',
  'README_ZH.md',
  'docs/reference/verification.md',
  'docs/zh/reference/verification.md',
];

const drifted = [];
let updatedCount = 0;

for (const rel of TARGET_FILES) {
  const abs = path.join(repoRoot, rel);
  if (!fs.existsSync(abs)) continue;
  const orig = fs.readFileSync(abs, 'utf8');
  let next = orig;
  for (const [name, content] of Object.entries(BLOCKS)) {
    const startTag = '<!-- AUTO-GENERATED:' + name + ' START -->';
    const endTag = '<!-- AUTO-GENERATED:' + name + ' END -->';
    if (!next.includes(startTag)) continue;
    const sIdx = next.indexOf(startTag);
    const eIdx = next.indexOf(endTag, sIdx);
    if (eIdx === -1) {
      console.error('Error: unclosed marker ' + startTag + ' in ' + rel);
      process.exit(1);
    }
    next = next.slice(0, sIdx + startTag.length) + '\n' + content + '\n' + next.slice(eIdx);
  }
  if (next !== orig) {
    if (checkMode) drifted.push(rel);
    else {
      fs.writeFileSync(abs, next, 'utf8');
      updatedCount++;
    }
  }
}

if (checkMode) {
  if (drifted.length > 0) {
    console.error('[DRIFT DETECTED] Verification stats blocks are out of sync in: ' + drifted.join(', '));
    console.error('Run: npm run docs:gen');
    process.exit(1);
  }
  console.log('Verification stats doc blocks OK (' + TARGET_FILES.length + ' files checked against verification/results.json).');
} else {
  console.log('Updated verification stats doc blocks in ' + updatedCount + ' file(s).');
}
