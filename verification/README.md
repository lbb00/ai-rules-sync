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
  Models general `dotfile` / `any` arbitrary target path resolution, cross-platform `copy` fallback mode with SHA-256 managed content-hash drift (`CleanManagedCopy` vs `UserModifiedCopy`), explicit `hardlink` live-link inode semantics (`HardlinkSlot`, never false-conflicted by upstream source edits), root-boundary safety against out-of-root targets, pre-existing unmanaged user file & user-modified copy preservation, `import(force: true)` backup & exact rollback across both copy-failure and link-failure windows with zero leaked backups, clean `unstow`, and `apply` idempotency (10 invariants: `TypeOK`, `RootBoundarySafety`, `UserFilePreservation`, `UserModifiedCopyPreservation`, `BackupAndRollbackConsistency`, `NoLeakedBackupsWhenIdle`, `NoOrphanManagedLinks`, `CleanUnstowNoManagedLinks`, `HardlinkNeverFalseConflict`, `ApplyIdempotency`).

Run both TLA+ specs via portable `scripts/verify-tla.mjs` (requires Java and `tla2tools.jar`; searches `$TLA2TOOLS_JAR`, `./tools/tla2tools.jar`, `~/.tla/tla2tools.jar`, `/workspace/tools/tla2tools.jar`):
```bash
pnpm run verify:tla
```

## 3. Lean 4 Machine-Checked Proofs

Location: `verification/lean/`
- `AiRulesSync/ConfigMerge.lean` (13 theorems): 3-layer merge precedence, associativity, idempotency, identity laws, and 4-tier `resolveSourceDir` precedence.
- `AiRulesSync/SyncModel.lean` (7 theorems): `applyState` idempotency, unmanaged user file preservation across all operations, exact state restoration on `add` and `import` rollback, and zero orphan managed links after `unstow`.
- `AiRulesSync/DotfileAny.lean` (19 theorems): `validateTargetPath` soundness (lexical + realpath symlinked-parent boundary), null-byte / absolute-escape / symlink-escape rejection, invalid-path state invariance, user-file preservation, `add` rollback exact restoration, `import` backup-and-rollback exact restoration across both copy-failure and link-failure windows (zero leaked backups), `apply` idempotency, clean `unstow`, `copy`-mode managed SHA-256 fingerprint preservation, and explicit `hardlink` inode-identity live-link semantics (upstream source edits never cause false conflicts; unlinking leaves source untouched).

Run via portable `scripts/verify-lean.mjs` (requires Lean 4 / `lake` on PATH or `~/.elan/bin`, pinned to `v4.14.0`; 39 theorems total, 0 `sorry`):
```bash
pnpm run verify:lean
```

## Run Everything

```bash
pnpm run verify:all
```

## Drift Guards (Model ↔ Code ↔ Docs)

Formal specs and documentation only stay trustworthy if divergence from TypeScript code fails loudly. Every guard below runs in `pnpm run check:drift` and `.github/workflows/verify.yml`:

### A. Formal Models ↔ Code
1. **Single-source contract (`src/verification-contract.ts` + `scripts/check-model-conformance.mjs`)**: compares shared enumerations and precedence orders (link modes, target classifications, TLA+ phases/slots, Lean hardlink classes, merge precedence, exit codes) across TypeScript, TLA+, and Lean.
2. **Traceability manifest & AST body hash (`verification/traceability.json` + `scripts/verify-trace.mjs`)**: maps every TLA+ invariant/action (24 entries) and Lean theorem (39 entries) to its TypeScript symbol(s) and Vitest test file(s), storing SHA-256 hashes of comment-stripped, whitespace-normalized AST bodies. Editing a modeled TS function without updating the manifest fails CI.
3. **Model-based TLA+ trace replay (`scripts/gen-tla-traces.mjs` + `src/__tests__/tla-trace-conformance.test.ts`)**: generates a deterministic seeded corpus (`verification/traces/*.traces.json`) from TLC simulation and replays every step against the real `DotfileManager` with fault injection, asserting the refinement mapping at every `Idle` state. `verify:traces:check` verifies the corpus matches the current TLA+ specs.
4. **Lean 4 ↔ TS differential testing (`verification/lean/AiRulesSync/Oracle.lean` + `src/__tests__/lean-differential.test.ts`)**: compiles an executable Lean oracle (`ais-lean-oracle`) and compares randomized `fast-check` inputs against the real TS `mergeLayeredConfigs`, `resolveSourceDir`, `assertSafeTargetPath`, and `DotfileManager.classifyTarget`.
5. **Runtime invariant hooks (`assertInvariant`)**: enabled under `AIS_VERIFY_INVARIANTS=1` in fuzz/CI runs to assert key state-machine invariants inside `DotfileManager`.

### B. Single Protocol (`spec/`) → Code & Docs
1. **Single-protocol code + docs generation (`spec/` + `scripts/spec-gen.mjs`)**: `spec/tools.json`, `spec/config.schema.json`, `spec/cli.json`, and TS Compiler API parsing of `src/plugins/{types,public}.ts` generate both `src/generated/*.generated.ts` and all structured EN/ZH reference docs (eliminating hand-maintained `docs/supported-tools.json`). Verified by `npm run spec:check` and `src/__tests__/spec-protocol.test.ts`.
2. **Verification stats doc blocks (`scripts/docs-gen.mjs`)**: renders `verification/results.json`-driven `<!-- AUTO-GENERATED:<NAME> START/END -->` stats blocks across READMEs and verification docs; `--check` fails on any diff.
2. **Data-driven verification stats (`verification/results.json` + `scripts/verify-all.mjs`)**: stores live Vitest/fuzz/TLC/Lean/adapter counts plus SHA-256 hashes of spec/Lean/test inputs; `docs:check` fails if `results.json` is stale.
3. **CLI example, JSON config & link validation (`scripts/check-docs-examples.mjs`)**: parses every `ais ...` command in fenced bash blocks against `ais schema --json`, validates JSON config snippets, and checks internal relative links and GitHub `main` links.

### Legitimate Update Workflow
When you intentionally change modeled TS code, a TLA+/Lean spec, or CLI flags:
1. Update the corresponding TLA+/Lean model (if semantics changed) and run `pnpm run verify:tla && pnpm run verify:lean`.
2. Refresh trace corpus & traceability hashes: `pnpm run verify:traces:gen && pnpm run verify:trace -- --update`.
3. Regenerate protocol code & docs, rebuild, and refresh verification numbers: `pnpm run spec:gen && pnpm run build && pnpm run verify:all && pnpm run docs:gen`.
4. Confirm everything is green: `pnpm run check:drift`.
