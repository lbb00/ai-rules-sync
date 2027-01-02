# Migrating from 0.x to 1.0

AIS 1.0 introduces an **explicit-only command surface** with zero mode guessing, uniform commands across all 84 tools, structured `--json` contracts, cross-platform `--link-mode`, and lightweight ESM plugins.

Your existing `ai-rules-sync.json`, `ai-rules-sync.local.json`, and `user.json` files remain compatible (`version: 1`).

## Breaking CLI Changes

| Pre-1.0 (Removed / Hidden) | AIS 1.0 Replacement | Notes |
|---|---|---|
| `ais add <name>` | `ais <tool> <subtype> add <name>` or `ais <subtype> add <name> --tools <list>` | Removed top-level mode guessing |
| `ais remove <name>` | `ais <tool> <subtype> remove <name>` or `ais <subtype> remove <name> --tools <list>` | Explicit tool or broadcast group |
| `ais user install` | `ais install -g` (or `ais install --global` / `-u`) | Folded into unified `ais install` |
| `ais cursor add <name>` | `ais cursor rules add <name>` | Single-subtype shortcuts now print the replacement command and exit non-zero |
| `ais windsurf add <name>` | `ais windsurf rules add <name>` | Explicit subtype required |
| `ais cline add <name>` | `ais cline rules add <name>` | Explicit subtype required |
| `ais agents-md add .` | `ais agents-md file add .` | Explicit subtype required |

## Behavioral & JSON Contract Changes

- **Strict config validation**: malformed JSON config files or configs declaring a `version` newer than the running AIS now fail fast with exit code `2` instead of silently falling back to an empty config.
- **Unknown tools fail fast**: `ais add-all --tools <unknown>` now exits non-zero (`2`) instead of warning and skipping.
- **`ais status --json`**: `project.inferredMode` was removed along with mode inference. Project and user sections now include compatibility diagnostics, and repositories selected via `--target` include `selectedByTarget`.
- **`ais search --json`**: now returns asset-centric grouped entries by default. Pass `--by-adapter` for the pre-1.0 adapter-expanded shape.
- **Out-of-tree state files**: managed copy/hardlink state moved from `.dotany-state.json` in the project root to `~/.ais/state/<project-hash>.json` (existing `.dotany-state.json` files migrate automatically).

## Updating Existing Scripts & CI

Replace legacy commands with explicit 1.0 invocations and add `--json` / `--dry-run` for CI safety:

```bash
# Restore project links in CI
ais install --json

# Restore user-level links on a new machine
ais install --global

# Add one asset to a single tool
ais cursor rules add react

# Broadcast one skill to multiple tools at once
ais skills add code-review --tools claude,codex,cursor

# Check link health and exit non-zero on issues
ais doctor --json
```

## Pinning Minimum AIS Version (`requiresAis`)

In shared rules repositories or team projects, you can declare `requiresAis` in `ai-rules-sync.json` so teammates running an older AIS binary get a clear upgrade diagnostic:

```json
{
  "version": 1,
  "requiresAis": ">=1.0.0"
}
```

## New in 1.0

- **84 verified tools / 241 adapters** generated uniformly from a single A–Z registry ([Supported Tools](/reference/supported-tools))
- **AI-Agent native CLI**: `--json`, `--dry-run`, `--no-input`, exit codes `0`–`4`, `ais schema`, `ais skill` ([AI Agents & Automation](/guide/ai-agents))
- **Cross-platform `--link-mode`**: `auto`, `symlink`, `junction`, `hardlink`, `copy` ([Cross-Platform & Link Modes](/guide/link-modes))
- **Lightweight ESM plugins**: custom Tool Adapters & 10 lifecycle hooks with default-deny trust ([ESM Plugins](/guide/plugins))
