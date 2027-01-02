# Architecture & Security

AIS 1.0 enforces a strict downward-layered architecture and mechanical security boundaries verified on every commit by `npm run check:arch` and ESLint.

## Layered Architecture

```text
entry (src/index.ts)          ← Single process.exit() boundary & CLI bootstrap
  │
  ▼
cli (src/cli/*)               ← Commander wiring, broadcast groups, formatting, JSON output
  │
  ▼
commands (src/commands/*)     ← Use-case orchestration (add, remove, install, add-all, lifecycle)
  │
  ▼
core / dotany / plugins       ← Sync engine, project-config, ESM plugin host, completion
  │
  ▼
adapters (src/adapters/*)     ← Declarative A–Z registry of 84 tools / 241 adapters
  │
  ▼
infra (errors, logger, git,   ← Pure low-level primitives (no upward imports)
       runtime, schema, utils)
```

## Mechanical Architecture Guards (`npm run check:arch`)

`scripts/check-architecture.mjs` parses the TypeScript AST of every non-test file under `src/` and enforces four invariants:

1. **Zero circular dependencies**: verified via Tarjan's strongly connected components (SCC) algorithm across the entire import graph.
2. **Strict downward layering**: lower layers (`infra`, `adapters`, `dotany`, `core`, `plugins`, `commands`) may never import higher layers (`cli`, `entry`).
3. **Single CLI exit boundary**: `process.exit()` is permitted **only** in `src/index.ts`; all other layers throw typed errors (`AisError`, `PluginError`, etc.) mapped to semantic exit codes `0`–`4`.
4. **Zero raw `console.*` in core layers**: `infra`, `adapters`, `dotany`, `plugin`, `plugins`, and `core` must use the injectable `Logger` (`src/logger.ts`), guaranteeing pure JSON on `stdout` under `--json`.

## Security & Trust Boundaries

### 1. Filesystem Containment (`dotany`)

- Every managed target path is validated by `assertSafeTargetPath` against the project (or `$HOME`) root boundary to block path traversal (`..` escapes and symlink escapes).
- Real user files and user-modified `--link-mode copy` files are never silently overwritten or deleted (conflict exit code `3`).
- Managed copy/hardlink metadata is written atomically outside the project tree in `~/.ais/state/<project-hash>.json`.

### 2. Default-Deny ESM Plugin Trust

- Plugins declared in `~/.config/ai-rules-sync/user.json` and `ai-rules-sync.local.json` are trusted because they live outside shared Git commits.
- Plugins declared in a repository's `ai-rules-sync.json` are **skipped by default without calling `import()`** so cloning an untrusted repository can never trigger silent code execution.
- Users opt in explicitly per command (`--allow-plugins`), per environment (`AIS_ALLOW_PLUGINS=1`), or per project (`ais plugin trust <specifier>`, stored atomically in `~/.ais/trusted-plugins.json` using canonical `realpath` keys).
- Custom plugin adapters cannot bypass `dotany` path safety or overwrite built-in adapters unless `override: true` is explicitly declared.

### 3. Non-Interactive Git Safety

- In non-interactive / `--json` / CI modes, Git subprocesses always receive `GIT_TERMINAL_PROMPT=0` and `GCM_INTERACTIVE=never`, preventing credential prompts from hanging agent or CI runs.

## Related Documents

- [1.0 Architecture Review Baseline](/architecture/review-1.0) — full pre/post refactor audit
- [Formal Verification & Drift Guards](/reference/verification) — TLA+/TLC, Lean 4, fuzzing, and drift guards
- [ESM Plugins Guide](/guide/plugins) — authoring and trusting plugins
