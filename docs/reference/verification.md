# Formal Verification & High-Intensity Testing

The 1.0 sync engine (`src/sync-engine.ts`, `src/dotany/manager.ts`, `src/project-config.ts`, and `src/dotany/manifest/json.ts`) is checked by three complementary layers. Each layer catches a different class of mistake: randomized testing explores real code paths, model checking exhausts a finite abstraction of the state machine, and Lean proofs establish the abstract properties for all inputs.

Source overview: [`verification/README.md`](https://github.com/lbb00/ai-rules-sync/blob/master/verification/README.md).

## The three layers

| Layer | What it checks | Where |
|---|---|---|
| 1. Property-based & stateful fuzzing | The real TypeScript implementation, with random inputs and random operation sequences | [`src/__tests__/fuzz/`](https://github.com/lbb00/ai-rules-sync/blob/master/src/__tests__/fuzz) |
| 2. TLA+ / TLC model checking | Every reachable state of a finite model of the sync & rollback state machine | [`verification/tla/SyncEngine.tla`](https://github.com/lbb00/ai-rules-sync/blob/master/verification/tla/SyncEngine.tla) |
| 3. Lean 4 proofs | Machine-checked theorems about config merge, source-dir resolution, and sync operations | [`verification/lean/`](https://github.com/lbb00/ai-rules-sync/tree/master/verification/lean) |

### 1. Property-based & stateful fuzzing (`fast-check` + Vitest)

- `manifest-config.fuzz.test.ts`
  - 3-layer config merge precedence (`local > project > user`), associativity, idempotency, determinism, identity, and non-mutation.
  - 4-tier `resolveSourceDir` precedence (`override > explicit > wildcard > default`).
  - Prototype pollution and inherited `Object.prototype` keys (`__proto__`, `constructor`, `prototype`, `toString`, `valueOf`, `hasOwnProperty`).
  - Malformed JSON, non-object JSON roots (`null`, arrays, primitives), invalid config versions, unusual Unicode keys, trailing slashes, and conflicting entries.
- `sync-engine.fuzz.test.ts`
  - Stateful model-based fuzzing of `DotfileManager` with random sequences of pre-existing user files, broken/dangling symlinks, `add` / `apply` / `remove` / `unstow`, and mid-operation fault injection (manifest write failure during `add`, failure after the original file is removed during `import`).
  - Direct `linkEntry` / `unlinkEntry` fuzzing: broken symlink replacement, user file preservation, idempotency, and rejection of path traversal (`..`) and null bytes.

### 2. TLA+ / TLC model checking

`SyncEngine.tla` models the multi-step sync and rollback state machine, including `CreateUserFile`, `CreateBrokenLink`, `BeginAdd` / `CommitAdd` / `FailAddAndRollback`, `BeginImport` / `CommitImport` / `FailImportAndRollback`, `Remove`, `Unstow`, and `BeginApply` / `StepApply` / `FinishApply`.

The model uses 3 slots and 2 sources. TLC exhaustively explores **166,718 states (31,519 distinct)**, search depth 16, with **0 invariant violations**.

| Invariant | Meaning |
|---|---|
| `TypeOK` | Every variable stays within its declared type. |
| `UserFilePreservation` | Pre-existing unmanaged user files are never destroyed or overwritten (except while that slot is mid-`import`, which is rolled back on failure). |
| `RollbackConsistency` | After a failure-induced rollback, the filesystem and manifest equal their pre-operation snapshots. |
| `NoOrphanManagedLinks` | Whenever the engine is idle, every managed symlink on disk has an identical manifest entry. |
| `CleanEmptyManifestHasNoManagedLinks` | When idle with an empty manifest (after `unstow`), no managed symlink remains. |
| `ApplyIdempotency` | Applying over an already-synced idle state is a pure no-op. |

### 3. Lean 4 machine-checked proofs

Lean is pinned to `v4.14.0`. `lake build` checks **20 theorems**, with **0 `sorry`**.

`AiRulesSync/ConfigMerge.lean` — 13 theorems modeling `mergeCombined`, `mergeLayeredConfigs`, and `resolveSourceDir`:

| Theorem | Statement |
|---|---|
| `mergeLayer_override_wins` | A key present in the override layer takes the override value. |
| `mergeLayer_fallback_base` | A key absent from the override layer keeps the base value. |
| `mergeThreeLayer_local_precedence` | In the 3-layer merge, `local` wins when it defines the key. |
| `mergeThreeLayer_project_precedence` | `project` wins when `local` does not define the key. |
| `mergeThreeLayer_user_fallback` | `user` is used only when neither `local` nor `project` defines the key. |
| `mergeLayer_assoc` | Merge is associative. |
| `mergeLayer_idem` | Merging a layer with itself returns that layer. |
| `mergeLayer_empty_left` | Merging an empty layer on the left is identity. |
| `mergeLayer_empty_right` | Merging an empty layer on the right is identity. |
| `resolveSourceDir_override_wins` | An explicit override beats every other source-dir setting. |
| `resolveSourceDir_explicit_wins` | A per-entry source dir beats the wildcard and the default. |
| `resolveSourceDir_wildcard_wins` | The wildcard (`*`) source dir beats the default. |
| `resolveSourceDir_default_fallback` | With nothing else set, the adapter default is used. |

`AiRulesSync/SyncModel.lean` — 7 theorems modeling `apply`, `add`, `import`, `remove`, and `unstow`:

| Theorem | Statement |
|---|---|
| `applyState_idempotent` | `applyState` is idempotent on any filesystem and manifest. |
| `applyState_preserves_userFile` | `applyState` never destroys or modifies an unmanaged user file. |
| `addRollback_exact_restoration` | Rolling back a failed `add` restores the exact pre-operation state. |
| `importRollback_exact_restoration` | Rolling back a failed `import` restores the exact pre-import state, including the original user file. |
| `removeSlot_preserves_userFile` | `remove` never deletes or alters an unmanaged user file. |
| `unstowState_preserves_userFile` | `unstow` never destroys an unmanaged user file. |
| `unstowState_no_managed_links` | After `unstow` on a consistent state, zero managed symlinks remain. |

## First-party tool path audit

Every adapter path was checked against first-party evidence: the tool's own source or package, a real CLI install where the tool runs on Linux, or the vendor's official documentation for closed-source tools. The ledger is [`verification/tool-source-audit.md`](https://github.com/lbb00/ai-rules-sync/blob/master/verification/tool-source-audit.md).

| Verification method | Tools |
|---|---:|
| First-party source / package | 41 |
| Closed source, official documentation | 42 |
| Open standard (`agents-md`) | 1 |
| **Total supported** | **84 tools / 241 adapters** |

The audit started from 86 tools / 243 adapters and removed entries with no first-party basis or that duplicated another tool: `codemaker`, `rovo` (duplicate of `rovodev`), and the `aider-skills` adapter. It also corrected paths, for example Antigravity CLI `agents`, Autohand Code CLI skills (`.autohand/skills`), and ForgeCode's global skills directory (`~/forge/skills`). The resulting tool list is strictly A-Z; see [Supported Tools](/reference/supported-tools).

## Run the checks

```bash
pnpm run test:fuzz      # fast-check property & fuzz tests
pnpm run verify:tla     # TLC (needs Java and tla2tools.jar; override with TLA2TOOLS_JAR)
pnpm run verify:lean    # Lean 4 / lake build
pnpm run verify:all     # test:fuzz, then verify:tla, then verify:lean
```

The full unit and contract suite, including the fuzz tests, runs with `pnpm exec vitest run`.
