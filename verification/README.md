# Formal Verification & High-Intensity Fuzzing Suite

This directory and `src/__tests__/fuzz/` provide three complementary assurance layers for the `ai-rules-sync` 1.0 sync engine (`src/sync-engine.ts`, `src/dotany/manager.ts`, `src/project-config.ts`, and `src/dotany/manifest/json.ts`):

## 1. Property-Based & Stateful Model-Based Fuzzing (`fast-check` + Vitest)

Location: `src/__tests__/fuzz/`
- `manifest-config.fuzz.test.ts`:
  - 3-layer config merge precedence (`local > project > user`), associativity, idempotency, determinism, identity, and non-mutation.
  - 4-tier `resolveSourceDir` precedence (`override > explicit > wildcard > default`).
  - Prototype pollution & inherited `Object.prototype` key resilience (`__proto__`, `constructor`, `prototype`, `toString`, `valueOf`, `hasOwnProperty`).
  - Malformed JSON, non-object JSON roots (`null`, arrays, primitives), invalid config versions, weird Unicode keys, trailing slashes, and conflicting entries.
- `sync-engine.fuzz.test.ts`:
  - Stateful model-based fuzzing of `DotfileManager` with random sequences of pre-existing user files, broken/dangling symlinks, normal `add`/`apply`/`remove`/`unstow`, and mid-operation fault injection (`add` manifest write failure, `import` failure after file removal).
  - Direct `linkEntry` / `unlinkEntry` fuzzing verifying broken symlink replacement, user file preservation, idempotency, and path traversal (`..`) / null-byte rejection.

Run:
```bash
pnpm test:fuzz
```

## 2. TLA+ Specification & TLC Model Checking

Location: `verification/tla/SyncEngine.tla`, `verification/tla/SyncEngine.cfg`

Models the multi-step 1.0 sync & rollback state machine (including `CreateUserFile`, `CreateBrokenLink`, `BeginAdd`/`CommitAdd`/`FailAddAndRollback`, `BeginImport`/`CommitImport`/`FailImportAndRollback`, `Remove`, `Unstow`, and `BeginApply`/`StepApply`/`FinishApply`).

Invariants exhaustively checked by TLC:
- `TypeOK`
- `UserFilePreservation`
- `RollbackConsistency`
- `NoOrphanManagedLinks`
- `CleanEmptyManifestHasNoManagedLinks`
- `ApplyIdempotency`

Run (requires Java and `tla2tools.jar`, override path via `TLA2TOOLS_JAR`):
```bash
pnpm verify:tla
```

## 3. Lean 4 Machine-Checked Proofs

Location: `verification/lean/`
- `AiRulesSync/ConfigMerge.lean`: 13 theorems proving 3-layer merge precedence, associativity, idempotency, identity laws, and 4-tier `resolveSourceDir` precedence.
- `AiRulesSync/SyncModel.lean`: 7 theorems proving `applyState` idempotency, unmanaged user file preservation across all operations, exact state restoration on `add` and `import` rollback, and zero orphan managed links after `unstow`.

Run (requires Lean 4 / `lake`, pinned to `v4.14.0`):
```bash
pnpm verify:lean
```

## Run Everything

```bash
pnpm verify:all
```
