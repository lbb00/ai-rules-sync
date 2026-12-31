#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeVerificationInputHashes } from './verify-all.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const checkMode = process.argv.includes('--check');
const B = '`';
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

const distCli = path.join(repoRoot, 'dist/index.js');
if (!fs.existsSync(distCli)) {
  console.error('Error: dist/index.js not found. Run: npm run build');
  process.exit(1);
}
const schemaRes = spawnSync('node', [distCli, 'schema', '--json'], { cwd: repoRoot, encoding: 'utf8' });
if (schemaRes.status !== 0) {
  console.error('Error running ais schema --json:', schemaRes.stderr);
  process.exit(1);
}
const schema = JSON.parse(schemaRes.stdout);

const syncStates = fmtNum(results.tla.SyncEngine.states);
const syncDistinct = fmtNum(results.tla.SyncEngine.distinctStates);
const syncInvs = results.tla.SyncEngine.invariants;
const dotStates = fmtNum(results.tla.DotfileAnySync.states);
const dotDistinct = fmtNum(results.tla.DotfileAnySync.distinctStates);
const dotInvs = results.tla.DotfileAnySync.invariants;

const exitCodesEn = [
  '| Exit Code | Name | Meaning |',
  '|---:|---|---|',
  ...schema.exitCodes.map(e => '| ' + B + e.code + B + ' | ' + B + e.name + B + ' | ' + e.description + ' |'),
].join('\n');

const EXIT_CODE_ZH = {
  0: '命令成功（包含幂等 no-op 和成功的 ' + B + '--dry-run' + B + '）。',
  1: '一般运行时错误，或 ' + B + 'ais doctor' + B + ' 发现 ' + B + 'missing' + B + '/' + B + 'stale' + B + ' 条目。',
  2: '参数/选项非法、未知工具或 profile、配置格式/版本不支持，或非交互模式下需要交互输入（' + B + 'NEEDS_INPUT' + B + '）。',
  3: '目标冲突（目标路径存在真实文件/目录、' + B + 'init' + B + ' 冲突未加 ' + B + '--force' + B + ' 或 ' + B + 'doctor' + B + ' 冲突）。绝不静默覆盖真实文件。',
  4: 'Git 操作、认证或远端网络失败（非交互模式下自动设置 ' + B + 'GIT_TERMINAL_PROMPT=0' + B + '）。',
};

const exitCodesZh = [
  '| 退出码 | 名称 | 含义 |',
  '|---:|---|---|',
  ...schema.exitCodes.map(e => '| ' + B + e.code + B + ' | ' + B + e.name + B + ' | ' + (EXIT_CODE_ZH[e.code] ?? e.description) + ' |'),
].join('\n');

const linkModesEn = [
  '| Value | Behavior |',
  '|---|---|',
  '| ' + B + 'auto' + B + ' *(default)* | ' + B + 'symlink' + B + ' → ' + B + 'junction' + B + ' (Windows directories) → ' + B + 'copy' + B + ' (files & directories) |',
  '| ' + B + 'symlink' + B + ' | Symbolic link only |',
  '| ' + B + 'junction' + B + ' | Windows directory junction only (directories) |',
  '| ' + B + 'hardlink' + B + ' | Explicit opt-in hardlink (files only; tracked by inode ' + B + '(dev, ino)' + B + ', never false-conflicted by upstream source edits) |',
  '| ' + B + 'copy' + B + ' | Independent copy with canonical SHA-256 fingerprint stored in ' + B + '~/.ais/state/<project-hash>.json' + B + ' (protects user-modified copies) |',
].join('\n');

const linkModesZh = [
  '| 取值 | 行为 |',
  '|---|---|',
  '| ' + B + 'auto' + B + ' *（默认）* | ' + B + 'symlink' + B + ' → ' + B + 'junction' + B + '（Windows 目录）→ ' + B + 'copy' + B + '（文件与目录） |',
  '| ' + B + 'symlink' + B + ' | 仅使用符号链接 |',
  '| ' + B + 'junction' + B + ' | 仅使用 Windows 目录联接（仅目录） |',
  '| ' + B + 'hardlink' + B + ' | 显式启用硬链接（仅文件；按 inode ' + B + '(dev, ino)' + B + ' 追踪，上游更新源文件不会误报冲突） |',
  '| ' + B + 'copy' + B + ' | 独立副本，规范化 SHA-256 指纹存储在项目外的 ' + B + '~/.ais/state/<project-hash>.json' + B + '（保护用户本地修改） |',
].join('\n');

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
  '- **' + B + 'DotfileAnySync.tla' + B + '** (2 inside targets, 1 outside escape target, 2 sources): **' + dotStates + ' states (' + dotDistinct + ' distinct)**, ' + dotInvs + ' invariants — covering root-boundary safety, ' + B + 'copy' + B + ' SHA-256 drift protection (' + B + 'UserModifiedCopyPreservation' + B + '), explicit ' + B + 'hardlink' + B + ' inode live-link semantics (' + B + 'HardlinkNeverFalseConflict' + B + '), and ' + B + 'import(force: true)' + B + ' rollback across both copy-failure and link-failure windows (' + B + 'BackupAndRollbackConsistency' + B + ', ' + B + 'NoLeakedBackupsWhenIdle' + B + ').',
].join('\n');

const tlaStatsZh = [
  'TLC 穷尽检验两套规范，均 **0 项不变式违例**：',
  '',
  '- **' + B + 'SyncEngine.tla' + B + '**（3 槽位、2 源）：**' + syncStates + ' 个状态（' + syncDistinct + ' 个唯一状态）**，' + syncInvs + ' 项不变式。',
  '- **' + B + 'DotfileAnySync.tla' + B + '**（2 个根内目标、1 个根外越界目标、2 源）：**' + dotStates + ' 个状态（' + dotDistinct + ' 个唯一状态）**，' + dotInvs + ' 项不变式——覆盖根边界安全、' + B + 'copy' + B + ' 模式 SHA-256 漂移保护（' + B + 'UserModifiedCopyPreservation' + B + '）、显式 ' + B + 'hardlink' + B + ' 的 inode 实时链接语义（' + B + 'HardlinkNeverFalseConflict' + B + '）以及 ' + B + 'import(force: true)' + B + ' 在复制失败与链接失败两个窗口下的精确回滚（' + B + 'BackupAndRollbackConsistency' + B + '、' + B + 'NoLeakedBackupsWhenIdle' + B + '）。',
].join('\n');

const leanStatsEn = 'Lean is pinned to ' + B + results.lean.version + B + '. ' + B + 'lake build' + B + ' checks **' + results.lean.theorems + ' theorems**, with **' + results.lean.sorry + ' ' + B + 'sorry' + B + '** (' + B + 'ConfigMerge.lean' + B + ': ' + (results.lean.byFile['ConfigMerge.lean'] ?? 0) + ', ' + B + 'SyncModel.lean' + B + ': ' + (results.lean.byFile['SyncModel.lean'] ?? 0) + ', ' + B + 'DotfileAny.lean' + B + ': ' + (results.lean.byFile['DotfileAny.lean'] ?? 0) + ').';
const leanStatsZh = 'Lean 固定为 ' + B + results.lean.version + B + '。' + B + 'lake build' + B + ' 检查 **' + results.lean.theorems + ' 条定理**，**' + results.lean.sorry + ' 个 ' + B + 'sorry' + B + '**（' + B + 'ConfigMerge.lean' + B + ' ' + (results.lean.byFile['ConfigMerge.lean'] ?? 0) + ' 条、' + B + 'SyncModel.lean' + B + ' ' + (results.lean.byFile['SyncModel.lean'] ?? 0) + ' 条、' + B + 'DotfileAny.lean' + B + ' ' + (results.lean.byFile['DotfileAny.lean'] ?? 0) + ' 条）。';
const vitestStatsEn = 'The full unit, CLI contract, TLA+ trace conformance, Lean differential, and fuzz suite (**' + results.vitest.files + ' test files / ' + results.vitest.tests + ' tests**) runs with ' + B + 'pnpm exec vitest run' + B + '.';
const vitestStatsZh = '包含模糊测试、TLA+ 轨迹回放与 Lean 差分测试在内的完整套件（**' + results.vitest.files + ' 个测试文件 / ' + results.vitest.tests + ' 项测试**）可通过 ' + B + 'pnpm exec vitest run' + B + ' 运行。';

const BLOCKS = {
  VERIFICATION_SUMMARY_EN: verificationSummaryEn,
  VERIFICATION_SUMMARY_ZH: verificationSummaryZh,
  TLA_STATS_EN: tlaStatsEn,
  TLA_STATS_ZH: tlaStatsZh,
  LEAN_STATS_EN: leanStatsEn,
  LEAN_STATS_ZH: leanStatsZh,
  VITEST_STATS_EN: vitestStatsEn,
  VITEST_STATS_ZH: vitestStatsZh,
  EXIT_CODES_EN: exitCodesEn,
  EXIT_CODES_ZH: exitCodesZh,
  LINK_MODES_EN: linkModesEn,
  LINK_MODES_ZH: linkModesZh,
};

const TARGET_FILES = [
  'README.md',
  'README_ZH.md',
  'docs/reference/verification.md',
  'docs/zh/reference/verification.md',
  'docs/reference/cli.md',
  'docs/zh/reference/cli.md',
  'docs/guide/ai-agents.md',
  'docs/zh/guide/ai-agents.md',
  'docs/guide/link-modes.md',
  'docs/zh/guide/link-modes.md',
  'skills/ais/SKILL.md',
];

const diffs = [];
let replacedBlocks = 0;

for (const rel of TARGET_FILES) {
  const abs = path.join(repoRoot, rel);
  if (!fs.existsSync(abs)) continue;
  const original = fs.readFileSync(abs, 'utf8');
  const re = /<!-- AUTO-GENERATED:([A-Z0-9_]+) START -->[\s\S]*?<!-- AUTO-GENERATED:\1 END -->/g;
  const updated = original.replace(re, (match, name) => {
    if (!(name in BLOCKS)) {
      diffs.push(rel + ': unknown AUTO-GENERATED block "' + name + '"');
      return match;
    }
    replacedBlocks++;
    return '<!-- AUTO-GENERATED:' + name + ' START -->\n' + BLOCKS[name] + '\n<!-- AUTO-GENERATED:' + name + ' END -->';
  });
  if (updated !== original) {
    if (checkMode) diffs.push(rel + ': AUTO-GENERATED block(s) out of date — run: npm run docs:gen');
    else { fs.writeFileSync(abs, updated, 'utf8'); console.log('Updated ' + rel); }
  }
}

const syncToolsArgs = checkMode ? ['scripts/sync-supported-tools.mjs', '--check'] : ['scripts/sync-supported-tools.mjs'];
const syncRes = spawnSync('node', syncToolsArgs, { cwd: repoRoot, encoding: 'utf8' });
if (syncRes.status !== 0) {
  diffs.push('sync-supported-tools.mjs failed: ' + (syncRes.stderr || syncRes.stdout || '').trim());
}

if (diffs.length > 0) {
  console.error('[DRIFT DETECTED] Documentation drift check failed (' + diffs.length + ' issue(s)):');
  for (const d of diffs) console.error('  -', d);
  process.exit(1);
}
console.log(checkMode
  ? 'Docs check OK (' + replacedBlocks + ' AUTO-GENERATED block(s) + supported-tools tables + results.json freshness verified).'
  : 'Docs generated OK (' + replacedBlocks + ' AUTO-GENERATED block(s) + supported-tools tables updated).'
);
