# Formal Verification & High-Intensity Fuzzing Suite

This directory and `src/__tests__/fuzz/` provide three complementary assurance layers for the `ai-rules-sync` 1.0 sync engine and general `dotfile` / `any` mode (`src/sync-engine.ts`, `src/dotany/manager.ts`, `src/dotany/sources/`, `src/project-config.ts`, and `src/dotany/manifest/json.ts`):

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
- `dotfile-any.fuzz.test.ts`:
  - Arbitrary target path validation fuzzing (`..` traversal, absolute escapes, null bytes, symlinked parent directory escapes, trailing slashes, Unicode filenames) across `assertSafeTargetPath`, `DotfileManager`, and `FileSystemSource`.
  - Overlapping target paths across `DotfileComposer` layers.
  - Stateful model-based fuzzing of `dotfile`/`any` sync, `import(..., { force: true })` backup & exact rollback of both user file and source store, conflict handling, idempotency, and manifest-less `stow`/`restow`/`unstow`.

Run:
```bash
pnpm run test:fuzz
```

## 2. TLA+ Specifications & TLC Model Checking

Location: `verification/tla/`
- `SyncEngine.tla` & `SyncEngine.cfg`:
  Models the 1.0 sync & rollback state machine (`TypeOK`, `UserFilePreservation`, `RollbackConsistency`, `NoOrphanManagedLinks`, `CleanEmptyManifestHasNoManagedLinks`, `ApplyIdempotency`).
- `DotfileAnySync.tla` & `DotfileAnySync.cfg`:
  Models general `dotfile` / `any` arbitrary target path resolution, cross-platform `copy` fallback mode with SHA-256 managed content-hash drift (`CleanManagedCopy` vs `UserModifiedCopy`), root-boundary safety against out-of-root targets, pre-existing unmanaged user file & user-modified copy preservation, `import` source backup & exact rollback with zero leaked backups, clean `unstow`, and `apply` idempotency (`TypeOK`, `RootBoundarySafety`, `UserFilePreservation`, `UserModifiedCopyPreservation`, `BackupAndRollbackConsistency`, `NoLeakedBackupsWhenIdle`, `NoOrphanManagedLinks`, `CleanUnstowNoManagedLinks`, `ApplyIdempotency`).

Run both TLA+ specs (requires Java and `tla2tools.jar`, override path via `TLA2TOOLS_JAR`):
```bash
pnpm run verify:tla
```

## 3. Lean 4 Machine-Checked Proofs

Location: `verification/lean/`
- `AiRulesSync/ConfigMerge.lean` (13 theorems): 3-layer merge precedence, associativity, idempotency, identity laws, and 4-tier `resolveSourceDir` precedence.
- `AiRulesSync/SyncModel.lean` (7 theorems): `applyState` idempotency, unmanaged user file preservation across all operations, exact state restoration on `add` and `import` rollback, and zero orphan managed links after `unstow`.
- `AiRulesSync/DotfileAny.lean` (16 theorems): `validateTargetPath` soundness (lexical + realpath symlinked-parent boundary), null-byte / absolute-escape / symlink-escape rejection, invalid-path state invariance, user-file preservation, `add` rollback exact restoration, `import` backup-and-rollback exact restoration (including zero leaked backups), `apply` idempotency, clean `unstow`, and `copy`-mode managed SHA-256 fingerprint preservation (user-modified copies never silently overwritten/deleted, clean copies removed, exact rollback restoration, and idempotent `copyApply`).

Run (requires Lean 4 / `lake`, pinned to `v4.14.0`):
```bash
pnpm run verify:lean
```

## Run Everything

```bash
pnpm run verify:all
```
