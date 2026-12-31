---
outline: [2, 3]
---

# CLI Commands

## Command Shape

Every command is explicit about which tool and subtype it targets — there's no mode-guessing. Three ways to reach the same entry:

```bash
ais cursor rules add react        # one tool, one subtype
ais rules add react --tools cursor,claude   # one subtype, several tools at once
ais rules add react --all         # every tool with a rules adapter
```

`ais ls` lists repositories (`ais list` also works). There's no top-level `add`/`remove` — always name a tool, a broadcast group, or both.


## Protocol Reference (Generated from `spec/cli.json`)

### Global Options

<!-- AUTO-GENERATED:CLI_GLOBAL_OPTIONS_EN START -->
| Flag | Description |
|---|---|
| `-v, --version` | Display version information |
| `-t, --target <repoName>` | Specify target rule repository (name or URL) |
| `--no-input` | Disable interactive prompts and fail fast if input is required |
| `--non-interactive` | Alias for --no-input |
| `-y, --yes` | Automatically answer yes to non-destructive prompts |
| `--json` | Output machine-readable JSON to stdout (implies --no-input) |
| `--allow-plugins` | Allow loading plugins declared in project ai-rules-sync.json |
| `--no-plugins` | Disable all plugin loading for this command |
<!-- AUTO-GENERATED:CLI_GLOBAL_OPTIONS_EN END -->

### Top-Level Commands

<!-- AUTO-GENERATED:CLI_COMMANDS_EN START -->
| Command | Subcommands | `--json` | `--dry-run` | Description |
|---|---|:---:|:---:|---|
| `ais add-all` | — | ✅ | ✅ | Discover and install all configurations from rules repository |
| `ais agents` | `add`, `add-all`, `list`, `remove` | — | — | Broadcast agents across tools (agy, aider-desk, augment, claude, cline, codebuddy, codewhale, codex, command-code, continue, copilot, copilot-cli, cortex-code, cursor, deepagents, devin, droid, fx, gemini, gitlab-duo, goose, grok-build, junie, kilo, kimi, kiro, letta-code, mimocode, mistral-vibe, musecode, openbitfun, opencode, openhands, qoder, qoder-cn, qwen, rovodev, tabnine, takt, theia, trae, xum, zcode, zero) |
| `ais check` | — | ✅ | — | Check for repository updates used by current config |
| `ais commands` | `add`, `add-all`, `list`, `remove` | — | — | Broadcast commands across tools (aider-desk, augment, bob, claude, cline, codebuddy, codewhale, command-code, crush, cursor, droid, gemini, gitlab-duo, goose, grok-build, junie, kilo, mimocode, opencode, qoder, qoder-cn, qwen, reasonix, roo, rovodev, tabnine, takt, theia, trae, windsurf, zcode, zoocode) |
| `ais completion` | `install` | — | — | Output shell completion script |
| `ais config` | `profile`, `repo`, `user` | — | — | Manage repository, profile, and user configuration |
| `ais doctor` | — | ✅ | — | Verify configured entries have healthy symlinks (read-only) |
| `ais env` | — | ✅ | — | Show AIS runtime, config, and repository diagnostics |
| `ais git` | — | — | — | Run git commands in the rules repository |
| `ais import` | — | ✅ | ✅ | Import an existing file/directory to rules repository (auto-detects tool) |
| `ais init` | — | ✅ | ✅ | Initialize an ai-rules-sync repository template (idempotent) |
| `ais install` | — | ✅ | ✅ | Install all entries from config (project scope by default) |
| `ais list` (`ls`) | — | ✅ | — | List all configured rules git repositories |
| `ais md` | `add`, `add-all`, `list`, `remove` | — | — | Broadcast md across tools (agents-md, aider, amp, bb, claude, codebuddy, codebuff, codewhale, codex, command-code, cortex-code, crush, deepagents, devin, droid, dsh, forgecode, fx, gemini, grok-build, hermes, kilo, kimi, kode, mimocode, musecode, openclaw, opencode, pi, qoder, qoder-cn, qwen, reasonix, replit, roo, rovodev, tabnine, theia, trae, warp, xum, zcode, zed, zero, zoocode) |
| `ais plugin` | `list`, `trust`, `untrust` | — | — | Inspect and manage ESM plugins and trust permissions |
| `ais prompts` | `add`, `add-all`, `list`, `remove` | — | — | Broadcast prompts across tools (codex, continue, copilot, kiro, mistral-vibe, pi) |
| `ais rules` | `add`, `add-all`, `list`, `remove` | — | — | Broadcast rules across tools (agy, aiassistant, aider-desk, augment, bob, claude, cline, codebuddy, codex, continue, cursor, gitlab-duo, goose, grok-build, junie, kiro, opencode, openhands, qoder, qoder-cn, qwen, roo, trae, trae-cn, windsurf, zoocode) |
| `ais schema` | `config` | ✅ | — | Output machine-readable JSON schema for CLI commands and options |
| `ais search` | — | ✅ | — | Search entries available in the rules repository |
| `ais skill` | — | ✅ | ✅ | Output or install the bundled SKILL.md for AI coding agents |
| `ais skills` | `add`, `add-all`, `list`, `remove` | — | — | Broadcast skills across tools (adal, agy, aiassistant, aider-desk, amp, android-studio, augment, autohand-code, bb, bob, claude, cline, codearts-agent, codebuddy, codewhale, codex, command-code, continue, copilot, copilot-cli, cortex-code, crush, cursor, deepagents, devin, droid, dsh, firebender, forgecode, fx, gemini, gitlab-duo, goose, grok-build, hermes, jcode, junie, kilo, kimchi, kimi, kiro, kode, letta-code, lingma, mcpjam, mimocode, minimax-code, mistral-vibe, musecode, mux, neovate, ona, openbitfun, openclaw, opencode, openhands, pi, pochi, pool, qoder, qoder-cn, qwen, reasonix, replit, roo, rovodev, tabnine, takt, theia, trae, trae-cn, warp, windsurf, workbuddy, xum, zcode, zed, zencoder, zenflow, zero, zoocode) |
| `ais status` | — | ✅ | — | Show repository and configuration status |
| `ais update` | — | ✅ | ✅ | Update repositories used by current config and reinstall entries |
| `ais use` | — | ✅ | ✅ | Configure rules repository (URL or local path) |
<!-- AUTO-GENERATED:CLI_COMMANDS_EN END -->

## Global Commands

### `ais use <repo>`

Set the current (default) rules repository.

```bash
ais use https://github.com/org/rules.git    # remote URL
ais use ~/my-rules-repo                      # local path
ais use company-rules                        # by name
```

### `ais ls`

List all registered repositories.

```bash
ais ls
ais ls --json
```

### `ais install`

Install all entries from config files (project scope by default).

```bash
ais install                 # project entries (from ai-rules-sync.json)
ais install -g              # user entries (from ~/.config/ai-rules-sync/user.json)
ais install --json
```

`-g, --global` (alias `-u, --user`) switches to user scope — there's no separate `ais user install` anymore.

### `ais init [name]`

Initialize a rules repository template.

```bash
ais init
ais init my-rules-repo
ais init --force                 # overwrite existing ai-rules-sync.json
ais init --no-dirs               # skip creating default source directories
ais init --only cursor copilot   # only include specified tools
ais init --exclude codex         # exclude specified tools
ais init --json
```

Subtypes shared by multiple tools (skills, agents, rules, commands, prompts) collapse to one `sourceDir` wildcard entry (`"*"`) instead of a line per tool; per-tool file subtypes (md, instructions, ...) stay explicit since their content differs by tool.

### `ais update`

Pull repository updates and reinstall entries.

```bash
ais update
ais update --user
ais update --dry-run
ais update --json
```

### `ais check`

Check whether repositories are behind upstream.

```bash
ais check
ais check --user
ais check --json
```

### `ais doctor`

Verify every configured entry actually has a healthy symlink — read-only, makes no changes and never clones a repo. Reports each entry as `ok`, `missing` (nothing at the target path), `conflict` (a real file/dir sits where a symlink should be), or `stale` (the symlink points somewhere other than the current repo source, or the source repo isn't available to verify against). Exits non-zero if anything needs attention, so it's usable as a CI check.

```bash
ais doctor
ais doctor --user             # also check user-scope entries
ais doctor --remote           # also fetch and verify repository recoverability
ais doctor --remote --no-fetch
ais doctor --json
```

`missing` → run `ais install` (or `ais install -g` for user entries) to relink. `conflict` needs manual resolution — AIS won't overwrite a real file. `stale` usually means the repo moved on since the entry was added; `ais update` refreshes it.

### `ais status`

Show project status (repos, symlinks, config files).

```bash
ais status
ais status --user                 # include user config status and compatibility warnings
ais status -t company-rules       # inspect a configured repository without switching currentRepo
ais status --json

ais env                            # version, executable, config paths, build identity, current repo
ais env --json
```

### `ais search [query]`

Search entries available in the repository.

```bash
ais search react
ais search --tools claude,cursor
ais search --configured           # only entries already in project config
ais search --unconfigured         # only entries not yet configured
ais search --by-adapter           # expand the default asset-centric view
ais search --json
```

### `ais add-all`

Discover and install every entry from the current repository.

```bash
ais add-all
ais add-all --dry-run             # preview without installing
ais add-all --tools cursor,copilot # filter by tools (unknown names error out)
ais add-all --interactive         # prompt for each entry
ais add-all --force               # overwrite existing
ais add-all --skip-existing       # skip entries already in config
ais add-all -l                    # save to ai-rules-sync.local.json
ais add-all --quiet               # minimal output
```

An unknown name passed to `--tools` exits non-zero with the supported-tools list, instead of silently skipping it.

### `ais import <name>`

Import an existing project file/directory into the repository, auto-detecting the tool/subtype.

```bash
ais import my-rule
ais import my-rule --dry-run
ais import my-rule --push
```

Prefer this when you don't know (or don't want to specify) the tool — for a specific tool, use `ais <tool> import` or `ais <tool> <subtype> import` instead.

## Tool Commands

Every one of the 30+ registered tools gets the same shape, generated from the adapter registry: `ais <tool> <subtype> add/remove/install/add-all/import`, plus tool-wide `ais <tool> install/add-all/import` across all of that tool's subtypes.

```bash
ais cursor rules add react              # add a Cursor rule
ais cursor rules add react my-alias -d dir  # with alias and custom target dir
ais cursor rules remove react           # (alias: rm)
ais claude skills add code-review       # add a Claude skill
ais copilot instructions add coding-style
ais cursor install                      # install all Cursor entries (every subtype)
ais cursor add-all                      # add every Cursor entry from the repository
ais cursor import my-rule               # import from project to repository (auto-detects subtype)
ais cursor rules import my-rule         # same, explicit subtype
```

::: tip
`ais <tool> add`/`ais <tool> remove` (no subtype) are hidden commands kept only so old tutorials fail with guidance instead of "unknown command" — they print the replacement command and exit non-zero rather than writing anything. Always name a subtype: `ais cursor rules add x`, not `ais cursor add x`.
:::

**Tools and subtypes** (representative — see [Supported Tools](/reference/supported-tools) for the full 30+ list):

| Tool | Subtypes (A–Z) | Example |
|------|----------------|---------|
| `agents-md` | file | `ais agents-md file add .` |
| `claude` | agents, md, rules, skills | `ais claude md add CLAUDE --user` |
| `cline` | agents, commands, rules, skills | `ais cline rules add x` |
| `codex` | agents, md, rules, skills | `ais codex md add AGENTS` |
| `copilot` | agents, instructions, prompts, skills | `ais copilot instructions add x` |
| `cursor` | agents, commands, rules, skills | `ais cursor rules add react` |
| `gemini` | agents, commands, md, skills | `ais gemini md add GEMINI` |
| `opencode` | agents, commands, rules, skills, tools | `ais opencode skills add x` |
| `trae` | agents, commands, rules, skills | `ais trae rules add x` |
| `warp` | skills | `ais warp skills add x` |
| `windsurf` | commands, rules, skills | `ais windsurf rules add x` |

Same command shape for every tool: `ais <tool> <subtype> add <name> [alias]`.

**`add` options:** `-l` local, `-u` user scope, `-d` target dir (repo-wide `-t` selects the source repository).
**`remove` options:** `-u` user scope, `--dry-run`.
**`install`/`add-all` options:** see each command's `--help`; they mirror the global `ais install`/`ais add-all` flags, scoped to the one tool.

## Broadcast Command Groups

Push one entry to several tools in a single command, instead of repeating `ais <tool> <subtype> add` per tool. One group per shared subtype: `skills`, `agents`, `rules`, `commands`, `md` (includes AGENTS.md), `prompts`.

```bash
ais skills add my-skill --tools claude,cursor,codex
ais skills add my-skill --all               # every tool with a skills adapter
ais skills add my-skill --profile personal --global
ais skills add a,b,c --tools claude,cursor  # comma-separate <name> to add several at once
ais skills remove my-skill --tools claude   # alias: rm
ais skills remove a,b,c --tools claude      # remove also takes a comma-separated list
ais skills list                             # what's configured, per tool
ais skills add my-skill --all --dry-run     # preview: will-add / skip: not-in-repo / skip: already-configured
ais skills add-all --tools claude,cursor    # discover and add every skill the repo has, to every listed tool
ais skills add-all --all --dry-run          # preview add-all without installing
```

```bash
ais agents add reviewer --all
ais rules add style-guide --tools cursor,windsurf
ais commands add deploy --all
ais md add AGENTS.md --tools agents-md,claude
ais prompts add release-notes --tools copilot
```

Every `<group> add/remove/list` takes exactly one of `--tools <list>` (comma-separated, repeatable), `--all`, or `--profile <name>`, plus `-g/--global` (alias `-u/--user`) for user scope and `--json`. `add` and `remove` additionally accept a comma-separated list of entry names/aliases to act on several at once — `add`'s optional alias argument only applies when a single name is given. `add` also takes `-l/--local`, `--dry-run`, and `--strict` (fail instead of warn when a tool has no matching repo entry).

`<group> add-all` discovers every entry the repository has for that subtype and adds each one not already configured, across every targeted tool — the broadcast-group equivalent of the per-tool `ais <tool> add-all`. It takes the same `--tools`/`--all`, `-g/--global`, `-l/--local`, `--dry-run`, and `--json` options, plus `-f/--force` to re-add entries that are already configured.

An unrecognized `--tools` name gets a "did you mean" suggestion; a tool with no adapter in that group but a known equivalent (e.g. Copilot's `instructions` for the `rules` group) is pointed at the exact replacement command instead of silently doing nothing. If a target's `add` finds a real, non-symlink file or directory already sitting at the destination, it refuses to overwrite it and reports `skip: conflict` instead of claiming success.

Global installs print each real target path and remind active agent sessions to restart. AIS also warns when the installed source is a local path, has uncommitted changes, lacks an upstream, or is ahead of its upstream, because a fresh machine cannot reproduce that asset yet.

## Other Commands

### `ais git <command>`

Run git commands in the repository.

```bash
ais git status
ais git pull
ais git push
ais git log --oneline
ais git status -t company-rules
```

### `ais completion [shell]`

Output or install shell tab completion (bash, zsh, fish).

```bash
ais completion install            # auto-detect shell and install
ais completion install --force    # force reinstall
ais completion bash               # output script only (for manual install)
```

### `ais config`

Manage configuration.

```bash
# Repository source directories (override where AIS looks for entries in a repo)
ais config repo set-source <repo> <tool.subtype> <path>
# Example: ais config repo set-source my-repo cursor.rules custom/rules
ais config repo show <repo>
ais config repo clear-source <repo> [tool.subtype]   # omit subtype to clear all
ais config repo list            # same as ais ls
ais config repo remove <repo> --dry-run
ais config repo remove <repo>   # config only; never deletes the local repository
ais config repo prune --dry-run # missing, temporary, and duplicate config entries
ais config repo prune

# Named tool profiles for broadcast commands
ais config profile set personal --tools claude,pi,codex
ais config profile list
ais config profile remove personal

# User config path
ais config user show
ais config user set <path>
ais config user reset
```


### `ais plugin`

Inspect and manage ESM plugins and persisted trust permissions (`~/.ais/trusted-plugins.json`).

```bash
ais plugin list --json
ais plugin trust ./ais-acme-plugin.mjs
ais plugin untrust ./ais-acme-plugin.mjs
ais --allow-plugins install
ais --no-plugins status --json
```

See the [ESM Plugins Guide](/guide/plugins) for custom adapter and lifecycle hook examples.

## AI-Agent & Non-Interactive Usage

Full walkthrough: [AI Agents & Automation](/guide/ai-agents).

`ais` is designed to be invoked safely by AI coding agents and CI pipelines:

- **Global flags**:
  - `--json` — Emit machine-readable JSON on `stdout` (even on errors) and route incidental logs to `stderr`. Implies `--no-input`.
  - `--no-input` / `--non-interactive` — Never block on stdin prompts; interactive-only flags such as `add-all -i` fail fast with exit code `2` (`NEEDS_INPUT`). Also active automatically when `CI=true` or stdin/stdout is not a TTY.
  - `-y, --yes` — Automatically accept non-destructive prompts.
- **Git subprocess safety**: In non-interactive mode, `GIT_TERMINAL_PROMPT=0` and `GCM_INTERACTIVE=never` are injected automatically so git never hangs waiting for credentials.
- **`--dry-run` & idempotency**: Mutating commands (`add`, `remove`, `install`, `add-all`, `import`, `init`, `use`, `update`, `config repo remove/prune`) support `--dry-run` with a structured `actions` plan in `--json` mode. Re-running `init`, `add`, or `install` when already in the desired state is a clean no-op (`changed: false`, exit `0`).

### `ais schema [command...]` & `ais --help --json`

Output a live, machine-readable JSON schema generated directly from the CLI command tree and adapter registry:

```bash
ais schema                      # full CLI schema, tools (A-Z), broadcast groups, exit codes
ais schema skills add           # schema for a specific command
ais schema config               # JSON Schema (Draft 2020-12) for all config files
ais schema config project       # project | user | global | repo
ais --help --json               # alias for ais schema
```

### `ais skill`

Output or install the bundled `SKILL.md` so AI coding agents immediately know how to invoke `ais` safely:

```bash
ais skill                               # print bundled SKILL.md
ais skill --json                        # JSON with path and content
ais skill --install ~/.claude/skills/ais
ais skill --install .agents/skills/ais --dry-run --json
```

### Exit Codes

<!-- AUTO-GENERATED:EXIT_CODES_EN START -->
| Exit Code | Name | Meaning |
|---:|---|---|
| `0` | `SUCCESS` | Command succeeded (including idempotent no-op and successful --dry-run). |
| `1` | `GENERAL_ERROR` | General runtime error or non-conflict doctor issue (missing/stale). |
| `2` | `INVALID_USAGE` | Invalid CLI arguments/options, unknown tool/profile, malformed/unsupported config, or interactive prompt required in non-interactive mode. |
| `3` | `CONFLICT` | Target conflict (real file/directory at symlink path, existing file without --force, or doctor conflict). |
| `4` | `GIT_ERROR` | Git operation, authentication, or remote network failure. |
<!-- AUTO-GENERATED:EXIT_CODES_EN END -->

## Migrating from pre-1.0

See the full [0.x → 1.0 Migration Guide](/guide/migration) for breaking changes, JSON contract updates, and `requiresAis`.

| Old | New |
|-----|-----|
| `ais add <name> [alias]` (top-level, guessed tool) | `ais <tool> <subtype> add <name> [alias]`, or `ais <subtype> add <name> --tools <tool>` |
| `ais remove <alias>` (top-level, guessed tool) | `ais <tool> <subtype> remove <alias>` — or if you don't remember which tool, `ais search --configured <alias>` first |
| `ais user install` | `ais install -g` |

## Cross-Platform Link Mode (`--link-mode`)

Full walkthrough: [Cross-Platform & Link Modes](/guide/link-modes).

Available on `add`, `add-all`, `install`, and `import` (tool, subtype, broadcast, and top-level):

<!-- AUTO-GENERATED:LINK_MODES_EN START -->
| Value | Behavior |
|---|---|
| `auto` *(default)* | `symlink` → `junction` (Windows directories) → `copy` (files & directories) |
| `symlink` | Symbolic link only |
| `junction` | Windows directory junction only (directories) |
| `hardlink` | Explicit opt-in hardlink (files only; tracked by inode `(dev, ino)`, never false-conflicted by upstream source edits) |
| `copy` | Independent copy with canonical SHA-256 fingerprint stored in `~/.ais/state/<project-hash>.json` (protects user-modified copies) |
<!-- AUTO-GENERATED:LINK_MODES_EN END -->

Invalid `--link-mode` values exit with code `2` (`INVALID_USAGE`). Running `ais git <args> --json` returns structured JSON `{ ok, command: "git", exitCode, stdout, stderr, errors }`.
