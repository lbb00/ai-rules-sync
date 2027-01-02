---
name: ais
description: Safely manage AI coding tool rules, skills, commands, agents, prompts, and instruction files across projects and user homes using the ai-rules-sync (ais) CLI.
---

# Using `ais` (ai-rules-sync) as an AI Agent

`ais` synchronizes rules, skills, commands, agents, prompts, and `AGENTS.md`/`CLAUDE.md` files from Git repositories into AI coding tools via symlinks.

## Golden Rules for Non-Interactive Agent Execution

1. **Always pass `--json`** (which automatically enables `--no-input` and keeps `stdout` clean JSON, routing incidental logs to `stderr`).
2. **Preview before mutating**: pass `--dry-run --json` first to inspect the exact `actions` plan.
3. **Never pass `-i` / `--interactive`** in non-TTY / agent environments — `ais` will fail fast with exit code `2` (`NEEDS_INPUT`).
4. **Verify after mutating**: run `ais doctor --json` (and `--user` for global installs) to confirm every symlink is healthy.
5. **Inspect live capabilities**: run `ais schema` or `ais schema <command>` (or `ais --help --json`) for the exact options, tools, and config schemas of the installed version.

## Semantic Exit Codes

<!-- AUTO-GENERATED:EXIT_CODES_EN START -->
| Exit Code | Name | Meaning |
|---:|---|---|
| `0` | `SUCCESS` | Command succeeded (including idempotent no-op and successful --dry-run). |
| `1` | `GENERAL_ERROR` | General runtime error or non-conflict doctor issue (missing/stale). |
| `2` | `INVALID_USAGE` | Invalid CLI arguments/options, unknown tool/profile, malformed/unsupported config, or interactive prompt required in non-interactive mode. |
| `3` | `CONFLICT` | Target conflict (real file/directory at symlink path, existing file without --force, or doctor conflict). |
| `4` | `GIT_ERROR` | Git operation, authentication, or remote network failure. |
<!-- AUTO-GENERATED:EXIT_CODES_EN END -->

## Standard Workflows

### Discover what is available and configured
```bash
ais env --json
ais status --user --json
ais search --json
ais doctor --user --json
```

### Add an asset to one tool (preview then apply)
```bash
ais cursor rules add react --dry-run --json
ais cursor rules add react --json
```

### Broadcast an asset across multiple tools
```bash
ais skills add code-review --tools claude,codex,cursor --dry-run --json
ais skills add code-review --tools claude,codex,cursor --json
# User/global scope:
ais skills add code-review --profile personal --global --json
```

### Install from existing config (idempotent)
```bash
ais install --dry-run --json
ais install --json
ais install --global --json
```

### Initialize a rules repository (idempotent)
```bash
ais init my-rules --dry-run --json
ais init my-rules --json
```

### Introspect CLI and config schemas
```bash
ais schema
ais schema skills add
ais schema config project
ais --help --json
```

### Cross-platform link strategy (`--link-mode`)
Supported on `add`, `add-all`, `install`, and `import`: `auto` (default: symlink → Win32 directory junction → copy), `symlink`, `junction`, `hardlink` (explicit opt-in for files, inode-tracked), or `copy` (SHA-256 fingerprint protected, state stored outside the project in `~/.ais/state/`). Invalid values exit with code `2`.
```bash
ais cursor rules add react --link-mode copy --json
ais install --link-mode copy --json
ais git status --short --json
```

### ESM plugins and trust boundaries
```bash
# Inspect loaded, disabled, and skipped (untrusted) plugins
ais plugin list --json

# Explicitly allow project plugins for one command or persist trust
ais --allow-plugins install --json
ais plugin trust ./my-plugin.mjs --json

# Disable all plugins for deterministic troubleshooting
ais --no-plugins status --json
```
