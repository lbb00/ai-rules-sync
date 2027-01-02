# AI Agents & Automation

AIS 1.0 is built to be operated reliably by AI coding agents, CI pipelines, and scripts — not only by humans at an interactive terminal.

## Golden Rules for Agent Execution

1. **Always pass `--json`**: emits a single structured JSON payload on `stdout` (for both success and error responses), routes incidental logs to `stderr`, and automatically implies `--no-input`.
2. **Preview before mutating**: pass `--dry-run --json` to inspect the exact `actions` plan before touching the filesystem.
3. **Never pass `-i` / `--interactive`**: in non-TTY or `--no-input` environments, interactive flags fail fast with exit code `2` (`NEEDS_INPUT`).
4. **Verify after mutating**: run `ais doctor --json` (or `ais doctor --user --json` for global scope) to confirm every managed link is healthy.
5. **Introspect live capabilities**: query `ais schema` instead of hardcoding tool names or flags.

## Non-Interactive Safety

Non-interactive mode activates automatically when any of the following holds:

- `--no-input` or `--non-interactive` is passed
- `--json` is passed
- `CI=true` is set in the environment
- `stdin` or `stdout` is not a TTY

In non-interactive mode:

- AIS never hangs waiting for terminal input.
- Git subprocesses automatically receive `GIT_TERMINAL_PROMPT=0` and `GCM_INTERACTIVE=never`, so missing credentials fail immediately with exit code `4` instead of blocking.
- Re-running `add`, `init`, or `install` when already in the desired state is an idempotent no-op (`changed: false`, exit code `0`).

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

## Live Schema Introspection (`ais schema`)

`ais schema` (and its alias `ais --help --json`) prints the live command tree, all 84 tools (strictly A–Z), broadcast groups, global options, exit codes, and JSON Schemas for project and user configs:

```bash
ais schema
ais schema skills add
ais schema config project
ais --help --json
```

## Bundled Agent Skill (`ais skill`)

AIS bundles an agent-ready skill document (`skills/ais/SKILL.md`) describing safe agent workflows:

```bash
ais skill                              # print bundled SKILL.md to stdout
ais skill --install .claude/skills     # install into an agent skill directory
```

## Recommended Agent Workflows

### Discover environment and configured assets

```bash
ais env --json
ais status --user --json
ais search --json
ais doctor --user --json
```

### Preview and apply an asset change

```bash
ais cursor rules add react --dry-run --json
ais cursor rules add react --json
```

### Broadcast across multiple tools or a profile

```bash
ais skills add code-review --tools claude,codex,cursor --dry-run --json
ais skills add code-review --tools claude,codex,cursor --json
ais skills add code-review --profile personal --global --json
```

### Structured Git inspection (`ais git --json`)

Run Git commands against the active rules repository cache with structured JSON output on both success and failure:

```bash
ais git status --short --json
```

## Next Steps

- [CLI Reference](/reference/cli) — complete command and flag list
- [Cross-Platform & Link Modes](/guide/link-modes) — `--link-mode` behavior across OSes
- [ESM Plugins](/guide/plugins) — `--allow-plugins` and `--no-plugins` in CI/agents
