# Architecture Review & Refactor Progress Checkpoint

- **Branch**: `feat/cli-1.0-redesign`
- **Baseline HEAD**: `1717781`
- **Last updated**: 2026-12-31 (UTC+8)

## Baseline Metrics (at `1717781`)
- Largest files: `src/index.ts` (1,800), `src/cli/broadcast.ts` (1,023), `src/dotany/manager.ts` (1,002), `src/project-config.ts` (797), `src/commands/lifecycle.ts` (681), `src/commands/handlers.ts` (575), `src/commands/add-all.ts` (570), `src/commands/install.ts` (487)
- Circular dependencies (SCC): 1 (`src/verification-contract.ts ↔ src/dotany/manager.ts`)
- Wrong-direction dependencies: 11
- `process.exit` call sites: 71 (across 4 files)
- Raw `console.*` in core/infra/dotany/adapters/plugin: 25 (`sync-engine.ts` 13, `dotany/manager.ts` 9, `git.ts` 3)
- `jscpd` duplication (non-test, non-individual-adapter): 45 clones, 521 lines (3.92%)
- Dead exports (unused anywhere in `src/`, excluding `verification-contract.ts` & `LINK_MODE_VALUES`): 50
- Verification: Vitest 63 files / 515 tests; TLC SyncEngine 166,718 states / 6 invariants; DotfileAnySync 1,641,081 states / 10 invariants; Lean 39 theorems / 0 sorry.

## Checklist (100% Complete in 1.0 — Zero Deferred Items)
- [x] Step 1: Architecture review (`docs/architecture/review-1.0.md`) + checkpoint file
- [x] Step 2: Golden contract tests (`src/__tests__/golden-contract.test.ts`, 4 tests / 18 snapshots green)
- [x] Step 3: Break cycle (0 SCC), fix 11 layering violations (0 wrong-direction edges), centralize error hierarchy (`src/errors.ts`, `src/runtime.ts`, `src/invariants.ts`, `src/action-plan.ts`, `src/cli/runner.ts`) & confine `process.exit` to 1 call in `src/index.ts`
- [x] Step 4: Split `src/index.ts` (1,800 -> 161 LOC) into `src/cli/commands/*` and extracted `src/cli/action-helpers.ts` to deduplicate `register.ts` & `tool-group.ts`
- [x] Step 5: Split `src/commands/handlers.ts` (575 -> 19 LOC barrel + 4 use-case modules) & removed/unexported dead code
- [x] Step 6: Added `scripts/check-architecture.mjs`, ESLint flat config (0 errors / 0 warnings), CI wiring, and `src/__tests__/architecture-and-errors.test.ts`
- [x] Step 7: Injectable core logger (`src/logger.ts`), eliminated all 25 raw `console.*` calls in core/infra/dotany/adapters/plugin, enforced via `check-architecture.mjs` & ESLint `no-console`, added `src/__tests__/logger.test.ts` (6 tests)
- [x] Step 8: Split `src/dotany/manager.ts` (1,002 -> 414 LOC facade + 4 modules: `target-safety.ts`, `link-ops.ts`, `query-ops.ts`, `import-ops.ts`) with model conformance & traceability manifest synced
- [x] Step 9: Split `src/project-config.ts` (780 -> 59 LOC barrel + 5 modules: `types.ts`, `paths.ts`, `merge.ts`, `resolve.ts`, `io.ts`) with Lean AST hashes preserved verbatim
- [x] Step 10: Split `src/cli/broadcast.ts` (1,024 -> 13 LOC barrel + 7 modules) and remaining oversized command files (`lifecycle.ts` 681 -> 20, `add-all.ts` 570 -> 18, `install.ts` 487 -> 21)
- [x] Step 11: Full verification green (`build`, `verify:all`, `verify:tla`, `verify:lean`, `verify:diff-lean`, `check:drift`, `docs:gen`, `docs:check`, `lint`, `check:arch`, `docs:build`, `npm pack --dry-run`)

## Final Metrics (Post-Refactor, 1.0 Complete)
- `src/index.ts`: 1,800 → **161 LOC** (-91%)
- `src/cli/broadcast.ts`: 1,024 → **13 LOC** barrel + 7 modules
- `src/dotany/manager.ts`: 1,002 → **414 LOC** facade + 4 modules
- `src/project-config.ts`: 780 → **59 LOC** barrel + 5 modules
- `src/commands/lifecycle.ts`: 681 → **20 LOC** barrel + 4 modules
- `src/commands/handlers.ts`: 575 → **19 LOC** barrel + 4 modules
- `src/commands/add-all.ts`: 570 → **18 LOC** barrel + 3 modules
- `src/commands/install.ts`: 487 → **21 LOC** barrel + 3 modules
- Circular dependencies (SCC): 1 → **0**
- Wrong-direction cross-layer imports: 11 → **0**
- `process.exit` call sites: 71 (4 files) → **1** (`src/index.ts` only)
- Raw `console.*` in core/infra/dotany/adapters/plugin: 25 → **0**
- ESLint (`--max-warnings=0`): **0 errors, 0 warnings**
- Vitest (with `AIS_VERIFY_INVARIANTS=1`): **66 files / 530 tests** (including 18 golden CLI contract snapshots & 6 logger tests)
- TLA+/TLC: `SyncEngine` **166,718 states** (31,519 distinct) / 6 invariants (0 violations); `DotfileAnySync` **1,641,081 states** (243,800 distinct) / 10 invariants (0 violations)
- Lean 4 (`v4.14.0`): **39 theorems, 0 `sorry`** + Lean ↔ TS differential oracle green
- `npm pack --dry-run`: **342 files**, 140.5 kB packed, **0 test files**
- Deferred items to 1.1: **0**
- Status: **ALL 1.0 ITEMS COMPLETE** (local commits only; not pushed).
