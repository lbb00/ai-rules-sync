# Architecture Review & Refactor Progress Checkpoint

- **Branch**: `feat/cli-1.0-redesign`
- **Baseline HEAD**: `1717781`
- **Last updated**: 2026-12-31 (UTC+8)

## Baseline Metrics (at `1717781`)
- Largest files: `src/index.ts` (1,800), `src/cli/broadcast.ts` (1,023), `src/dotany/manager.ts` (1,002), `src/project-config.ts` (797), `src/commands/lifecycle.ts` (681), `src/commands/handlers.ts` (575)
- Circular dependencies (SCC): 1 (`src/verification-contract.ts ↔ src/dotany/manager.ts`)
- Wrong-direction dependencies: 11
- `process.exit` call sites: 71 (across 4 files)
- `jscpd` duplication (non-test, non-individual-adapter): 45 clones, 521 lines (3.92%)
- Dead exports (unused anywhere in `src/`, excluding `verification-contract.ts` & `LINK_MODE_VALUES`): 50
- Verification: Vitest 63 files / 515 tests; TLC SyncEngine 166,718 states / 6 invariants; DotfileAnySync 1,641,081 states / 10 invariants; Lean 39 theorems / 0 sorry.

## Checklist
- [x] Step 1: Architecture review (`docs/architecture/review-1.0.md`) + checkpoint file
- [x] Step 2: Golden contract tests (`src/__tests__/golden-contract.test.ts`, 4 tests / 18 snapshots green)
- [x] Step 3: Break cycle (0 SCC), fix 11 layering violations (0 wrong-direction edges), centralize error hierarchy (`src/errors.ts`, `src/runtime.ts`, `src/invariants.ts`, `src/action-plan.ts`, `src/cli/runner.ts`) & confine `process.exit` to 1 call in `src/index.ts`
- [x] Step 4: Split `src/index.ts` (1,800 -> 160 LOC) into `src/cli/commands/*` and extracted `src/cli/action-helpers.ts` to deduplicate `register.ts` & `tool-group.ts`
- [x] Step 5: Split `src/commands/handlers.ts` (575 -> 19 LOC barrel + 4 use-case modules) & removed/unexported dead code
- [x] Step 6: Added `scripts/check-architecture.mjs`, ESLint flat config (0 errors / 0 warnings), CI wiring, and `src/__tests__/architecture-and-errors.test.ts`
- [ ] Step 7: Traceability check/update, full verification (`verify:all`, `verify:tla`, `verify:lean`, `verify:diff-lean`, `check:drift`, `docs:check`, `docs:build`, `npm pack --dry-run`, coverage)

## Next Step
Implement Step 7: Full verification (`verify:all`, `verify:tla`, `verify:lean`, `verify:diff-lean`, `check:drift`, `docs:gen`, `docs:check`, `docs:build`, `npm pack --dry-run`, coverage), clean caches, final commit.
