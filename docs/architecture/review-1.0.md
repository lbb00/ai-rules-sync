# Architecture Review — `ai-rules-sync` 1.0 (`feat/cli-1.0-redesign`)

> **中文摘要**：本评审基于提交 `1717781`（293 个非测试 TypeScript 源文件，含 84 个工具 / 241 个适配器），通过 TypeScript Compiler API 依赖图分析与 `jscpd` 重复代码扫描，识别出 1 处循环依赖（`src/verification-contract.ts ↔ src/dotany/manager.ts`）、11 条反向跨层依赖（含 `adapters/base.ts → sync-engine.ts` 以及 `git.ts` / `commands/*` 反向依赖 `cli/*`）、71 处散落的 `process.exit` 调用、12 个超过 400 行的巨型文件（以 1,800 行的 `src/index.ts` 和 1,023 行的 `src/cli/broadcast.ts` 为首），以及 45 处精确重复代码块（521 行 / 3.92%，集中在 `broadcast.ts` / `register.ts` / `tool-group.ts` / `index.ts`）。下文给出 P0/P1/P2 分级问题清单与目标分层架构，并作为后续无破坏性重构的基线。

---

## 1. Codebase Inventory & Module Map

- **Baseline commit**: `1717781` (`feat/cli-1.0-redesign`)
- **Total TypeScript files in `src/`**: 338 (293 non-test, 45 test files)
- **Tools / Adapters**: 84 tools / 241 adapters (strictly A-Z ordered)
- **Verification baseline**: Vitest 63 files / 515 tests; TLC `SyncEngine` (166,718 states / 6 invariants) & `DotfileAnySync` (1,641,081 states / 10 invariants); Lean 4 (39 theorems / 0 `sorry`).

### Current Module Dependency Matrix (Non-test `src/`)

Generated via TypeScript Compiler API AST import graph (`/tmp/arch-audit.mjs`):

| From Layer | To Layer | Edge Count | Assessment |
| --- | --- | ---: | --- |
| `entry` (`src/index.ts`) | `cli` / `commands` / `completion` / `adapters` / `root-core` | 30 | Entry point is bloated (1,800 LOC) |
| `cli` (`src/cli/*`) | `cli` / `commands` / `adapters` / `dotany` / `root-core` | 47 | Acceptable downward edges; heavy duplication |
| `commands` (`src/commands/*`) | `cli` | **6** | **Violation**: commands import `cli/runtime`, `cli/errors`, `cli/output` |
| `commands` (`src/commands/*`) | `adapters` / `dotany` / `root-core` / `commands` | 48 | Acceptable downward edges |
| `completion` (`src/completion*`) | `cli` | **1** | **Violation**: `completion.ts → cli/runtime.ts` |
| `root-core` (`src/*.ts`) | `cli` | **3** | **Violation**: `git.ts → cli/{errors,runtime}`, `verification-contract.ts → cli/errors` |
| `adapters` (`src/adapters/*`) | `root-core` (`src/sync-engine.ts`) | **1** | **Violation**: `adapters/base.ts → sync-engine.ts` |
| `dotany` (`src/dotany/*`) | `root-core` (`src/verification-contract.ts`) | **1** | **Cycle**: `dotany/manager.ts ↔ verification-contract.ts` |

---

## 2. Structural Findings

### 2.1 Circular Dependencies (1 SCC)
- `src/verification-contract.ts` ↔ `src/dotany/manager.ts`
  - `verification-contract.ts` imports `type TargetClassification` from `dotany/manager.ts`, while `dotany/manager.ts` imports runtime `assertInvariant` from `verification-contract.ts`.

### 2.2 Wrong-Direction Dependencies (11 Edges)
1. `src/adapters/base.ts → src/sync-engine.ts` — Adapter factory calls `engineUnlinkEntry`, coupling the declarative adapter layer to the higher-level sync engine.
2. `src/git.ts → src/cli/errors.ts` & `src/cli/runtime.ts` — Low-level Git infrastructure depends on CLI presentation/runtime modules.
3. `src/verification-contract.ts → src/cli/errors.ts` — Formal verification contract depends on CLI layer.
4. `src/commands/add-all.ts → src/cli/{output,runtime}.ts`
5. `src/commands/install.ts → src/cli/output.ts`
6. `src/commands/lifecycle.ts → src/cli/{errors,output,runtime}.ts`
7. `src/completion.ts → src/cli/runtime.ts`

### 2.3 Giant Files (> 400 LOC, Non-Test)

| Lines | File | Responsibility / Smell |
| ---: | --- | --- |
| 1,800 | `src/index.ts` | Bootstrap + 20+ Commander subcommand definitions + inline action handlers + ad-hoc error/exit handling |
| 1,023 | `src/cli/broadcast.ts` | Multi-tool broadcast add/remove/install/update + option wiring + preview formatting + 9 `process.exit` calls |
| 1,002 | `src/dotany/manager.ts` | Core dotfile sync engine (heavily verified by TLA+/Lean; keep behavioral core intact) |
| 797 | `src/project-config.ts` | Three-layer config merge + source/target resolution + dependency CRUD |
| 681 | `src/commands/lifecycle.ts` | Update/check/prune/status lifecycle orchestration |
| 575 | `src/commands/handlers.ts` | Mixed `handleAdd`, `handleRemove`, `previewImport`, `handleImport`, ignore management |
| 570 | `src/commands/add-all.ts` | Repo discovery + interactive/non-interactive batch install |
| 567 | `src/adapters/index.ts` | Declarative A-Z registry of 241 adapters (expected size) |
| 547 | `src/completion/scripts.ts` | Shell completion templates for bash/zsh/fish (expected size) |
| 521 | `src/cli/register.ts` | Single-adapter Commander subcommand registration + duplicated action wrappers |
| 487 | `src/commands/install.ts` | Project/user install orchestration |
| 434 | `src/cli/tool-group.ts` | Tool-group Commander registration + duplicated action wrappers |

### 2.4 Code Duplication (`jscpd`)
Scanned `src/` excluding `__tests__` and individual declarative adapter files (`src/adapters/*.ts`):
- **45 exact clones**, **521 duplicated lines (3.92%)**, **3,704 duplicated tokens (4.49%)** across 50 files (13,282 LOC).
- Hotspots:
  - `src/cli/register.ts` ↔ `src/cli/tool-group.ts` ↔ `src/index.ts` (install/add/remove/import option wiring, `--link-mode` validation, `--json` envelope emission, error/exit blocks).
  - `src/cli/broadcast.ts` internal duplication across `add` / `remove` / `install` / `update` subcommands.
  - `assertSafeTargetPath` + `safeRealpath` duplicated verbatim between `src/sync-engine.ts` and `src/dotany/manager.ts`.

### 2.5 Error Handling & Process Exit Audit
- **71 `process.exit` calls** scattered across 4 files:
  - `src/index.ts`: 47
  - `src/cli/broadcast.ts`: 9
  - `src/cli/register.ts`: 8
  - `src/cli/tool-group.ts`: 7
- Many command actions catch errors inline, manually format JSON vs text, and call `process.exit(code)` directly instead of throwing typed errors to a single CLI runner/error boundary.
- Error types are currently flat (`CliError` only in `src/cli/errors.ts`) rather than a domain error hierarchy (`AisError` / `UsageError` / `ConflictError` / `GitError` / `NotFoundError`) placed in the infra layer.

### 2.6 IO Mixed into Logic (`console.*` Audit)
- 311 `console.*` calls across 14 files, including core/command modules:
  - `src/index.ts` (84), `src/commands/config.ts` (39), `src/cli/broadcast.ts` (38), `src/commands/handlers.ts` (37), `src/completion.ts` (30), `src/commands/install.ts` (18), `src/commands/add-all.ts` (16), `src/sync-engine.ts` (13), `src/dotany/manager.ts` (9), `src/git.ts` (3).
- Core modules (`git.ts`, `sync-engine.ts`, `dotany/manager.ts`) check `isJsonMode()` or log directly to `console`.

### 2.7 Dead / Unused Exports
- 61 exports in non-test `src/` are not imported by any file in `src/` (including tests):
  - 10 are intentional contract constants in `src/verification-contract.ts` parsed via AST by `scripts/check-model-conformance.mjs`.
  - 1 is `LINK_MODE_VALUES` in `src/cli/errors.ts`, also parsed by `scripts/check-model-conformance.mjs`.
  - ~50 are genuinely unused internal exports (helper functions like `getDefaultAdapter`, `getToolAdapters`, `resolveBatchExitCode`, `isYesMode`, `findCommandByPath`, `getBundledSkillPath`, `parseSourceDirParam`, `detectImportAdapter`, `resolveScopeAdapters`, `selectStrictFailures`, and unused internal interfaces).

---

## 3. Target Layering Architecture

Strict acyclic downward dependency rule:

```text
entry (src/index.ts)
  │  thin bootstrap + top-level error boundary (ONLY place calling process.exit)
  ▼
cli/ (src/cli/*)
  │  Commander command modules, shared option builders, action runner, JSON/text rendering
  ▼
commands/ (src/commands/*)
  │  Use-case orchestration (handlers/add, handlers/remove, handlers/import, install, add-all, lifecycle, doctor, config...)
  ▼
core (src/sync-engine.ts, src/project-config.ts, src/config.ts, src/dotany/*, src/plugin/*, src/completion*)
  │  Sync engine, dotany link/fallback manager, 3-layer config merge, git-repo/manifest plugins
  ▼
adapters/ (src/adapters/*)
  │  Declarative adapter metadata & source/target resolvers (NEVER imports sync-engine, commands, or cli)
  ▼
infra (src/errors.ts, src/runtime.ts, src/invariants.ts, src/action-plan.ts, src/git.ts, src/utils.ts)
     Typed error hierarchy + exit codes, runtime execution context, invariant hook, git wrapper, fs/path helpers
```

### Architectural Invariants Enforced by `scripts/check-architecture.mjs`
1. **Zero circular dependencies** across all non-test `src/**/*.ts` files.
2. **No upward imports**:
   - `infra` never imports `adapters/`, `core`, `commands/`, `cli/`, or `index.ts`.
   - `adapters/` never imports `sync-engine.ts`, `commands/`, `cli/`, or `index.ts`.
   - `dotany/` never imports `adapters/`, `commands/`, `cli/`, or `index.ts`.
   - `core` never imports `commands/`, `cli/`, or `index.ts`.
   - `commands/` never imports `cli/` or `index.ts`.
   - `cli/` never imports `index.ts`.
3. **Single exit boundary**: `process.exit` is permitted **only** in `src/index.ts`.

---

## 4. Prioritized Findings & Refactor Plan

### P0 — Structural Integrity & Contract Safety
- **P0-1**: Add golden CLI contract tests (`src/__tests__/golden-contract.test.ts`) locking `ais schema --json`, `--help --json`, representative `--json` / `--dry-run` outputs, error envelopes, and exit codes 0–4 before refactoring.
- **P0-2**: Break the `src/verification-contract.ts ↔ src/dotany/manager.ts` cycle by extracting `src/invariants.ts`.
- **P0-3**: Eliminate all 11 wrong-direction dependencies:
  - Move typed error hierarchy (`AisError` / `CliError` / subclasses + `ExitCode`) to `src/errors.ts`.
  - Move runtime flags to `src/runtime.ts` and `ActionPlanItem` to `src/action-plan.ts`.
  - Decouple `src/adapters/base.ts` from `src/sync-engine.ts`.
- **P0-4**: Centralize CLI error handling and remove all 71 scattered `process.exit` calls outside `src/index.ts` via a shared `src/cli/runner.ts` action wrapper.

### P1 — Decomposition & Deduplication
- **P1-1**: Split `src/index.ts` (1,800 LOC → < 150 LOC bootstrap) into modular command registration files under `src/cli/commands/`.
- **P1-2**: Extract shared option builders & action helpers (`src/cli/shared-options.ts`, `src/cli/action-helpers.ts`) to deduplicate `broadcast.ts`, `register.ts`, `tool-group.ts`, and CLI commands.
- **P1-3**: Split `src/commands/handlers.ts` (575 LOC) by use case (`handlers/context.ts`, `handlers/add.ts`, `handlers/remove.ts`, `handlers/import.ts`) with a thin compatibility barrel.
- **P1-4**: Deduplicate `assertSafeTargetPath` between `src/sync-engine.ts` and `src/dotany/manager.ts` (while preserving TLA+/Lean traceability hashes).
- **P1-5**: Add `scripts/check-architecture.mjs` and wire it into `npm run check:drift` and `.github/workflows/verify.yml`.

### P2 — Code Hygiene, Linting & Coverage
- **P2-1**: Remove or unexport dead exports (~50 unused exports outside verification contracts).
- **P2-2**: Add ESLint flat config (`eslint.config.mjs` with `typescript-eslint`) achieving 0 errors and **0 warnings**, wired into `npm run lint` and CI.
- **P2-3**: Add edge-case tests for typed errors, exit-code mapping, CLI runner, and split handler modules; report Vitest coverage.

---

## 5. Resolution Summary — 1.0 Complete (Zero Deferred Items)

Every finding in this review — including all items originally considered for follow-up — has been resolved in 1.0 on `feat/cli-1.0-redesign`:

| Item | Before | After | Guard / Verification |
| --- | --- | --- | --- |
| Circular dependencies (SCC) | 1 | **0** | `scripts/check-architecture.mjs` (Tarjan SCC) |
| Wrong-direction cross-layer imports | 11 | **0** | `scripts/check-architecture.mjs` |
| `process.exit` call sites | 71 (4 files) | **1** (`src/index.ts` only) | `scripts/check-architecture.mjs` |
| Raw `console.*` in core/infra/dotany/adapters/plugin | 25 (`sync-engine`, `dotany/manager`, `git`) | **0** (injectable `src/logger.ts`) | `scripts/check-architecture.mjs` + ESLint `no-console` |
| `src/index.ts` | 1,800 LOC | **161 LOC** + `src/cli/commands/*` | Golden CLI contract snapshots (18/18) |
| `src/cli/broadcast.ts` | 1,024 LOC | **13 LOC** barrel + 7 modules (`src/cli/broadcast/*`) | Golden CLI contract snapshots (18/18) |
| `src/dotany/manager.ts` | 1,002 LOC | **414 LOC** facade + 4 modules (`target-safety`, `link-ops`, `query-ops`, `import-ops`) | TLA+ replay + Lean oracle + `verify:trace` |
| `src/project-config.ts` | 797 LOC | **59 LOC** barrel + 5 modules (`types`, `paths`, `merge`, `resolve`, `io`) | Lean oracle + `verify:trace` (AST hashes preserved) |
| `src/commands/lifecycle.ts` | 681 LOC | **20 LOC** barrel + 4 modules (`types`, `check`, `update`, `init`) | Full Vitest + golden contracts |
| `src/commands/handlers.ts` | 575 LOC | **19 LOC** barrel + 4 modules (`context`, `add`, `remove`, `import`) | Full Vitest + golden contracts |
| `src/commands/add-all.ts` | 570 LOC | **18 LOC** barrel + 3 modules (`types`, `discover`, `install`) | Full Vitest |
| `src/commands/install.ts` | 487 LOC | **21 LOC** barrel + 3 modules (`types`, `project`, `user`) | Full Vitest + golden contracts |
| ESLint (`--max-warnings=0`) | none | **0 errors, 0 warnings** | `npm run lint` + CI |
| Deferred items remaining | — | **0** | All resolved in 1.0 |

### Final 1.0 Verification Baseline
- `tsc` (`build` & `--noEmit`): **0 errors**
- `npm run lint`: **0 errors, 0 warnings**
- `npm run check:arch`: **338 files, 0 cycles, 0 layer violations, 0 core `console.*` calls, single exit boundary in `src/index.ts`**
- Vitest (with `AIS_VERIFY_INVARIANTS=1`): **66 files / 530 tests** (100% pass, including 18 golden CLI contract snapshots, 6 injectable logger tests, 18 fuzz tests, TLA+ trace replay, and Lean differential oracle)
- TLA+ / TLC: `SyncEngine` **166,718 states** (31,519 distinct) / 6 invariants (0 violations); `DotfileAnySync` **1,641,081 states** (243,800 distinct) / 10 invariants (0 violations)
- Lean 4 (`v4.14.0`): **39 theorems, 0 `sorry`** + Lean ↔ TS differential oracle pass
- `npm run check:drift`: all 6 drift checks pass (architecture, model conformance, traceability 76 AST hashes, TLA+ trace corpus, generated docs, docs examples & links)
- VitePress docs build: **0 errors**
- `npm pack --dry-run`: **342 files**, 140.5 kB packed, **0 test files**
