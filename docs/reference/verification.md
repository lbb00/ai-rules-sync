# Formal Verification & High-Intensity Testing

The 1.0 sync engine (`src/sync-engine.ts`, `src/dotany/manager.ts`, `src/project-config.ts`, and `src/dotany/manifest/json.ts`) is checked by three complementary layers. Each layer catches a different class of mistake: randomized testing explores real code paths, model checking exhausts a finite abstraction of the state machine, and Lean proofs establish the abstract properties for all inputs.

Source overview: [`verification/README.md`](https://github.com/lbb00/ai-rules-sync/blob/main/verification/README.md).

## The three layers

| Layer | What it checks | Where |
|---|---|---|
| 1. Property-based & stateful fuzzing | The real TypeScript implementation, with random inputs and random operation sequences | [`src/__tests__/fuzz/`](https://github.com/lbb00/ai-rules-sync/blob/main/src/__tests__/fuzz) |
| 2. TLA+ / TLC model checking | Every reachable state of finite models of the sync, rollback, `dotfile`/`any`, and link-fallback state machines | [`SyncEngine.tla`](https://github.com/lbb00/ai-rules-sync/blob/main/verification/tla/SyncEngine.tla) & [`DotfileAnySync.tla`](https://github.com/lbb00/ai-rules-sync/blob/main/verification/tla/DotfileAnySync.tla) |
| 3. Lean 4 proofs | Machine-checked theorems about config merge, source-dir resolution, and sync operations | [`verification/lean/`](https://github.com/lbb00/ai-rules-sync/tree/main/verification/lean) |

### 1. Property-based & stateful fuzzing (`fast-check` + Vitest)

- `manifest-config.fuzz.test.ts`
  - 3-layer config merge precedence (`local > project > user`), associativity, idempotency, determinism, identity, and non-mutation.
  - 4-tier `resolveSourceDir` precedence (`override > explicit > wildcard > default`).
  - Prototype pollution and inherited `Object.prototype` keys (`__proto__`, `constructor`, `prototype`, `toString`, `valueOf`, `hasOwnProperty`).
  - Malformed JSON, non-object JSON roots (`null`, arrays, primitives), invalid config versions, unusual Unicode keys, trailing slashes, and conflicting entries.
- `sync-engine.fuzz.test.ts`
  - Stateful model-based fuzzing of `DotfileManager` with random sequences of pre-existing user files, broken/dangling symlinks, `add` / `apply` / `remove` / `unstow`, and mid-operation fault injection (manifest write failure during `add`, failure after the original file is removed during `import`).
  - Direct `linkEntry` / `unlinkEntry` fuzzing: broken symlink replacement, user file preservation, idempotency, and rejection of path traversal (`..`) and null bytes.
- `dotfile-any.fuzz.test.ts`
  - Arbitrary target path safety (`..` traversal, absolute escapes, null bytes, symlinked parent escapes, trailing slashes, Unicode names) across `assertSafeTargetPath`, `DotfileManager`, and `FileSystemSource`.
  - Stateful model-based fuzzing of `dotfile`/`any` sync, `copy`/`hardlink`/`auto` fallback modes, SHA-256 user-edit drift protection, `import(force: true)` backup & exact rollback, and manifest-less `stow`/`unstow`.

### 2. TLA+ / TLC model checking

`SyncEngine.tla` models the multi-step sync and rollback state machine, including `CreateUserFile`, `CreateBrokenLink`, `BeginAdd` / `CommitAdd` / `FailAddAndRollback`, `BeginImport` / `CommitImport` / `FailImportAndRollback`, `Remove`, `Unstow`, and `BeginApply` / `StepApply` / `FinishApply`.

<!-- AUTO-GENERATED:TLA_STATS_EN START -->
Two specifications are exhaustively checked by TLC with **0 invariant violations**:

- **`SyncEngine.tla`** (3 slots, 2 sources): **166,718 states (31,519 distinct)**, 6 invariants.
- **`DotfileAnySync.tla`** (2 slots, 2 sources, symlink / junction / hardlink / copy + atomic import rollback): **1,641,081 states (243,800 distinct)**, 10 invariants.
<!-- AUTO-GENERATED:TLA_STATS_EN END -->

| Invariant | Meaning |
|---|---|
| `TypeOK` | Every variable stays within its declared type. |
| `UserFilePreservation` | Pre-existing unmanaged user files are never destroyed or overwritten (except while that slot is mid-`import`, which is rolled back on failure). |
| `RollbackConsistency` | After a failure-induced rollback, the filesystem and manifest equal their pre-operation snapshots. |
| `NoOrphanManagedLinks` | Whenever the engine is idle, every managed symlink on disk has an identical manifest entry. |
| `CleanEmptyManifestHasNoManagedLinks` | When idle with an empty manifest (after `unstow`), no managed symlink remains. |
| `ApplyIdempotency` | Applying over an already-synced idle state is a pure no-op. |

### 3. Lean 4 machine-checked proofs

<!-- AUTO-GENERATED:LEAN_STATS_EN START -->
Currently **39 machine-checked theorems**, **0 `sorry`** (Lean v4.14.0), verified by `npm run verify:lean`.
<!-- AUTO-GENERATED:LEAN_STATS_EN END -->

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

Every adapter path was checked against first-party evidence: the tool's own source or package, a real CLI install where the tool runs on Linux, or the vendor's official documentation for closed-source tools. The ledger is [`verification/tool-source-audit.md`](https://github.com/lbb00/ai-rules-sync/blob/main/verification/tool-source-audit.md).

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
pnpm run verify:tla     # Portable scripts/verify-tla.mjs (Java + tla2tools.jar; override via TLA2TOOLS_JAR)
pnpm run verify:lean    # Portable scripts/verify-lean.mjs (Lean 4 / lake on PATH or ~/.elan/bin)
pnpm run verify:all     # test:fuzz, then verify:tla, then verify:lean
```

<!-- AUTO-GENERATED:VITEST_STATS_EN START -->
Full suite: **69 test files / 560 tests** (including **3 fuzz suites / 18 fuzz tests**), verified with `AIS_VERIFY_INVARIANTS=1`.
<!-- AUTO-GENERATED:VITEST_STATS_EN END -->

## Drift Guards (Model ↔ Code ↔ Docs)
```text
  ┌──────────────────────┐       shared contract + AST hashes        ┌────────────────────────────┐
  │  TypeScript Source   │ ◄───────────────────────────────────────► │  TLA+ Specs & Lean 4 Proofs │
  │  src/dotany, config  │   TLA+ trace replay + Lean oracle fuzz    │  (0 violations, 0 sorry)   │
  └──────────┬───────────┘                                           └─────────────┬──────────────┘
             │ ais schema --json                                                   │
             │ & check-docs-examples                                               │ verify:all
             ▼                                                                     ▼
  ┌───────────────────────────────────────────────────────────────────────────────────────────────┐
  │  verification/results.json (input-hashed) ──► scripts/docs-gen.mjs ──► README / Docs / SKILL  │
  └───────────────────────────────────────────────────────────────────────────────────────────────┘
```


Formal specs and documentation only stay trustworthy if divergence from TypeScript code fails loudly. Every guard below runs in `pnpm run check:drift` and `.github/workflows/verify.yml`:

### A. Formal Models ↔ Code
1. **Single-source contract (`src/verification-contract.ts` + `scripts/check-model-conformance.mjs`)**: compares shared enumerations and precedence orders (link modes, target classifications, TLA+ phases/slots, Lean hardlink classes, merge precedence, exit codes) across TypeScript, TLA+, and Lean.
2. **Traceability manifest & AST body hash (`verification/traceability.json` + `scripts/verify-trace.mjs`)**: maps every TLA+ invariant/action (24 entries) and Lean theorem (39 entries) to its TypeScript symbol(s) and Vitest test file(s), storing SHA-256 hashes of comment-stripped, whitespace-normalized AST bodies. Editing a modeled TS function without updating the manifest fails CI.
3. **Model-based TLA+ trace replay (`scripts/gen-tla-traces.mjs` + `src/__tests__/tla-trace-conformance.test.ts`)**: generates a deterministic seeded corpus (`verification/traces/*.traces.json`) from TLC simulation and replays every step against the real `DotfileManager` with fault injection, asserting the refinement mapping at every `Idle` state. `verify:traces:check` verifies the corpus matches the current TLA+ specs.
4. **Lean 4 ↔ TS differential testing (`verification/lean/AiRulesSync/Oracle.lean` + `src/__tests__/lean-differential.test.ts`)**: compiles an executable Lean oracle (`ais-lean-oracle`) and compares randomized `fast-check` inputs against the real TS `mergeLayeredConfigs`, `resolveSourceDir`, `assertSafeTargetPath`, and `DotfileManager.classifyTarget`.
5. **Runtime invariant hooks (`assertInvariant`)**: enabled under `AIS_VERIFY_INVARIANTS=1` in fuzz/CI runs to assert key state-machine invariants inside `DotfileManager`.

### B. Single Protocol (`spec/`) → Code & Docs
1. **Single-protocol code + docs generation (`spec/` + `scripts/spec-gen.mjs`)**: three canonical protocol files (`spec/tools.json`, `spec/config.schema.json`, `spec/cli.json`) plus TS Compiler API introspection of `src/plugins/{types,public}.ts` generate **both** runtime TypeScript modules (`src/generated/*.generated.ts`: tool/adapter descriptors, embedded config JSON Schemas + runtime validator, CLI exit codes/broadcast groups) **and** all structured EN/ZH reference docs (84-tool / 241-adapter matrices, 44 per-tool asset path tables, CLI global options & command tables, configuration reference, plugin API & lifecycle hooks). Hand-maintained `docs/supported-tools.json` has been eliminated. `npm run spec:check` fails on any code or doc drift, and `src/__tests__/spec-protocol.test.ts` verifies exact 1:1 parity against the live `adapterRegistry` and Commander tree.
2. **Verification stats doc blocks (`scripts/docs-gen.mjs`)**: renders `verification/results.json`-driven `<!-- AUTO-GENERATED:<NAME> START/END -->` stats blocks across READMEs and verification docs; `--check` fails on any diff.
2. **Data-driven verification stats (`verification/results.json` + `scripts/verify-all.mjs`)**: stores live Vitest/fuzz/TLC/Lean/adapter counts plus SHA-256 hashes of spec/Lean/test inputs; `docs:check` fails if `results.json` is stale.
4. **CLI example, JSON config & link validation (`scripts/check-docs-examples.mjs`)**: parses every `ais ...` command in fenced bash blocks against `ais schema --json`, validates JSON config snippets with the generated `validateConfigDocument` from `spec/config.schema.json`, and checks internal relative links and GitHub `main` links.

### Legitimate Update Workflow
When you intentionally change modeled TS code, a TLA+/Lean spec, or CLI flags:
1. Update the corresponding TLA+/Lean model (if semantics changed) and run `pnpm run verify:tla && pnpm run verify:lean`.
2. Refresh trace corpus & traceability hashes: `pnpm run verify:traces:gen && pnpm run verify:trace -- --update`.
3. Regenerate protocol code & docs, rebuild, and refresh verification numbers: `pnpm run spec:gen && pnpm run build && pnpm run verify:all && pnpm run docs:gen`.
4. Confirm everything is green: `pnpm run check:drift`.
