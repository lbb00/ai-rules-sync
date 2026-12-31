# AI Rules Sync

<p align="center">
  <img src="./assets/readme/banner.svg" width="100%" alt="AIS: multiple Git repositories clone into a global cache, then symlink into every project">
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/ai-rules-sync"><img src="https://badgen.net/npm/v/ai-rules-sync" alt="npm version"></a>
  <a href="https://github.com/lbb00/ai-rules-sync/blob/main/LICENSE"><img src="https://img.shields.io/github/license/lbb00/ai-rules-sync.svg" alt="Unlicense"></a>
  <a href="https://www.npmjs.com/package/ai-rules-sync"><img src="https://img.shields.io/npm/dw/ai-rules-sync.svg" alt="npm downloads"></a>
</p>

<p align="center">
  <a href="./README.md">English</a> ·
  <a href="./README_ZH.md">中文</a> ·
  <a href="https://lbb00.github.io/ai-rules-sync/"><strong>Documentation</strong></a>
</p>

**AI Rules Sync (AIS)** — Install, compose, update, and publish native agent assets from multiple Git repositories across all your projects.

> **AIS is an asset federation toolkit, not a format converter.** It keeps your files exactly as they are — skills, rules, commands, agents — and syncs them via symbolic links. Edit once, update everywhere.

---

## Why AIS

| AIS | Other tools |
|---|---|
| **Symlinks** — upstream changes are instant | Copy files — must re-run to update |
| **Many repos → many projects** — compose and remap per project | One project at a time |
| **Native assets** — no format conversion | Rewrite / re-generate your files |
| **Import → publish → review** workflow | One-way consumption only |
| **370 KB, 5 dependencies** | Often 10+ MB with deep dependency trees |
| **Git-native** — works with any Git remote | Tied to specific registries or APIs |

AIS is complementary to format-conversion tools. Use AIS to manage and sync native assets; use another tool if you need to rewrite formats.

---

## Installation

```bash
npm install -g ai-rules-sync
```

macOS via Homebrew:

```bash
brew tap lbb00/ai-rules-sync https://github.com/lbb00/ai-rules-sync
brew install ais
```

```bash
ais --version
ais completion install    # optional tab completion
```

---

## Quick Start

**Use assets from a repository**

```bash
cd your-project
ais cursor rules add react -t https://github.com/your-org/rules-repo.git

# After the first add, omit -t
ais cursor rules add vue
ais copilot instructions add coding-standards
ais claude skills add code-review
```

**Share existing assets**

```bash
ais cursor rules import my-custom-rule
ais cursor rules import my-rule --push
```

**Restore for teammates / CI**

```bash
ais install    # reads ai-rules-sync.json
```

**Personal configs (`--global`, alias `--user`)**

```bash
ais config profile set personal --tools claude,pi,codex
ais skills add code-review --profile personal --global
ais install --global    # restore on a new machine
ais doctor --user --remote
```

Use `ais env` to confirm the executable, version, config paths, build identity, and current rules repository.

---

## How it works

1. **Clone** — repositories land in `~/.config/ai-rules-sync/repos/`
2. **Compose** — each project picks repos from the cache and remaps directories
3. **Symlink** — projects link into the cache; they do not copy files
4. **Update** — `git pull` in the cache updates every linked project

| File | Scope | Committed |
|------|-------|-----------|
| `ai-rules-sync.json` | Shared, per-project | Yes |
| `ai-rules-sync.local.json` | Private, per-project | No |
| `user.json` (`~/.config/ai-rules-sync/`) | Personal, per-machine | Optional (dotfiles) |

| Command | Role |
|---------|------|
| `ais add` | Link an asset from a repository into this project |
| `ais import` | Copy an asset into the repository, then replace it with a symlink |
| `ais install` | Recreate all symlinks from `ai-rules-sync.json` |

Full command list, config schema, and per-tool guides: **[Documentation](https://lbb00.github.io/ai-rules-sync/)**.

---

## AI Agent-Friendly CLI

`ais` is built to be driven by AI coding agents and CI, not only by humans at a terminal.

- **`--json`** — structured result on `stdout` (including errors); incidental logs go to `stderr`. Implies `--no-input`.
- **`--dry-run`** — preview every mutating command (`add`, `remove`, `install`, `add-all`, `import`, `init`, `use`, `update`, `config repo remove/prune`) without writing; with `--json` the plan is returned as `actions`.
- **`--no-input` / `--non-interactive`** — never block on prompts. Interactive-only flags fail fast with exit code `2`. Non-interactive mode is also automatic when `CI=true` or stdin/stdout is not a TTY, and Git subprocesses get `GIT_TERMINAL_PROMPT=0` (plus `GCM_INTERACTIVE=never`) so they never wait for credentials.
- **Idempotent** — re-running `add`, `init`, or `install` when already in the desired state is a no-op (`changed: false`, exit `0`).
- **Self-describing** — `ais schema [command...]` (alias `ais --help --json`) prints the live command tree, tools (A-Z), and config JSON Schema.
- **Built-in skill** — `ais skill` prints the bundled [`skills/ais/SKILL.md`](./skills/ais/SKILL.md); `ais skill --install <dir>` installs it for an agent.

<!-- AUTO-GENERATED:EXIT_CODES_EN START -->
| Exit Code | Name | Meaning |
|---:|---|---|
| `0` | `SUCCESS` | Command succeeded (including idempotent no-op and successful --dry-run). |
| `1` | `GENERAL_ERROR` | General runtime error or non-conflict doctor issue (missing/stale). |
| `2` | `INVALID_USAGE` | Invalid CLI arguments/options, unknown tool/profile, malformed/unsupported config, or interactive prompt required in non-interactive mode. |
| `3` | `CONFLICT` | Target conflict (real file/directory at symlink path, existing file without --force, or doctor conflict). |
| `4` | `GIT_ERROR` | Git operation, authentication, or remote network failure. |
<!-- AUTO-GENERATED:EXIT_CODES_EN END -->

```bash
ais cursor rules add react --dry-run --json
ais install --json
ais schema
ais skill
```

---

## Cross-Platform Link Fallback (`--link-mode`)

The underlying `dotany` engine supports per-target link strategies via `--link-mode <auto|symlink|junction|hardlink|copy>` on `add`, `add-all`, `install`, and `import` (persisted per-entry as `linkMode` in `ai-rules-sync.json`):

- **`auto` (default)**: `symlink` → `junction` (Windows directories) → `copy` (files and directories). Pure symlink workspaces create zero extra state files.
- **`copy`**: stores canonical SHA-256 fingerprints outside the project tree (`~/.ais/state/<project-hash>.json`) so `git status` stays clean and user-modified copies are never silently overwritten or deleted.
- **`hardlink`** *(explicit opt-in for files only)*: tracked by inode `(dev, ino)` identity rather than snapshot hashes, so upstream source updates never trigger false conflicts.

---

## Lightweight ESM Plugin System

AIS 1.0 supports lightweight ESM plugins (`import { definePlugin } from 'ai-rules-sync/plugin'`) for registering **custom Tool Adapters** and **JS lifecycle hooks** (`before*/after*` on `add`, `remove`, `install`, `update`, `import`). Project-level plugins in `ai-rules-sync.json` are never executed silently — pass `--allow-plugins`, set `AIS_ALLOW_PLUGINS=1`, or run `ais plugin trust <specifier>`. See [docs/guide/plugins.md](./docs/guide/plugins.md).

## Formal Verification & High-Intensity Testing

The 1.0 sync engine is checked by three complementary layers, plus a first-party audit of every adapter path:

<!-- AUTO-GENERATED:VERIFICATION_SUMMARY_EN START -->
| Layer | Location | Result |
|---|---|---|
| Property-based & stateful fuzzing (`fast-check` + Vitest) | [`src/__tests__/fuzz/`](./src/__tests__/fuzz) | 3 fuzz suites (18 tests); 67 Vitest files / 538 tests total |
| TLA+ / TLC model checking | [`SyncEngine.tla`](./verification/tla/SyncEngine.tla) & [`DotfileAnySync.tla`](./verification/tla/DotfileAnySync.tla) | `SyncEngine`: 166,718 states (31,519 distinct), 6 invariants; `DotfileAnySync`: 1,641,081 states (243,800 distinct), 10 invariants — 0 violations |
| Lean 4 machine-checked proofs | [`verification/lean/`](./verification/lean) | 39 theorems, 0 `sorry` (Lean v4.14.0) |
| First-party adapter source audit | [`verification/tool-source-audit.md`](./verification/tool-source-audit.md) | 84 tools / 241 adapters checked against tool source, packages, or official docs |
<!-- AUTO-GENERATED:VERIFICATION_SUMMARY_EN END -->

```bash
pnpm run test:fuzz      # fast-check property & fuzz tests
pnpm run verify:tla     # TLC model checking (Java + tla2tools.jar)
pnpm run verify:lean    # Lean 4 lake build
pnpm run verify:all     # all three
```

Details: [Formal Verification](https://lbb00.github.io/ai-rules-sync/reference/verification) · [`verification/README.md`](./verification/README.md).

---

## Supported Tools

_This table is generated from `docs/supported-tools.json` via `npm run docs:sync-tools`._

<!-- SUPPORTED_TOOLS_TABLE:START -->
| Tool | rules | skills | commands | agents | AGENTS.md | tools | prompts | instructions |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| AdaL | — | ✅ | — | — | — | — | — | — |
| Aider | — | — | — | — | ✅ | — | — | — |
| AiderDesk | ✅ | ✅ | ✅ | ✅ | — | — | — | — |
| Amp | — | ✅ | — | — | ✅ | — | — | — |
| Antigravity CLI | ✅ | ✅ | ✅ | ✅ | — | — | — | — |
| Augment Code | ✅ | ✅ | ✅ | ✅ | — | — | — | — |
| Autohand Code CLI | — | ✅ | — | — | — | — | — | — |
| bb | — | ✅ | — | — | ✅ | — | — | — |
| Claude Code | ✅ | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Cline | ✅ | ✅ | ✅ | ✅ | — | — | — | — |
| CodeArts Agent | — | ✅ | — | — | — | — | — | — |
| CodeBuddy | ✅ | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Codebuff | — | — | — | — | ✅ | — | — | — |
| Codewhale | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Command Code | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Continue | ✅ | ✅ | — | ✅ | — | — | ✅ | — |
| Crush | — | ✅ | ✅ | — | ✅ | — | — | — |
| Cursor | ✅ | ✅ | ✅ | ✅ | — | — | — | — |
| Deep Agents | — | ✅ | — | ✅ | ✅ | — | — | — |
| DeepSeek Harness (dsh) | — | ✅ | — | — | ✅ | — | — | — |
| Devin | — | ✅ | — | ✅ | ✅ | — | — | — |
| Factory Droid | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Firebender | — | ✅ | — | — | — | — | — | — |
| ForgeCode | — | ✅ | — | — | ✅ | — | — | — |
| fx | — | ✅ | — | ✅ | ✅ | — | — | — |
| Gemini CLI | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Gemini in Android Studio | — | ✅ | — | — | — | — | — | — |
| GitHub Copilot | — | ✅ | — | ✅ | — | — | ✅ | ✅ |
| GitHub Copilot CLI | — | ✅ | — | ✅ | — | — | — | — |
| GitLab Duo CLI | ✅ | ✅ | ✅ | ✅ | — | — | — | — |
| Goose | ✅ | ✅ | ✅ | ✅ | — | — | — | — |
| Grok Build | ✅ | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Hermes Agent | — | ✅ | — | — | ✅ | — | — | — |
| IBM Bob | ✅ | ✅ | ✅ | — | — | — | — | — |
| jcode | — | ✅ | — | — | — | — | — | — |
| JetBrains AI Assistant | ✅ | ✅ | — | — | — | — | — | — |
| JetBrains Junie | ✅ | ✅ | ✅ | ✅ | — | — | — | — |
| Kilo Code | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Kimchi | — | ✅ | — | — | — | — | — | — |
| Kimi Code CLI | — | ✅ | — | ✅ | ✅ | — | — | — |
| Kiro | ✅ | ✅ | — | ✅ | — | — | ✅ | — |
| Kode | — | ✅ | — | — | ✅ | — | — | — |
| Letta Code | — | ✅ | — | ✅ | — | — | — | — |
| Lingma | — | ✅ | — | — | — | — | — | — |
| MCPJam | — | ✅ | — | — | — | — | — | — |
| Meta Muse Code | — | ✅ | — | ✅ | ✅ | — | — | — |
| MiMo Code | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| MiniMax Code | — | ✅ | — | — | — | — | — | — |
| Mistral Vibe | — | ✅ | — | ✅ | — | — | ✅ | — |
| Mux | — | ✅ | — | — | — | — | — | — |
| Neovate | — | ✅ | — | — | — | — | — | — |
| Ona | — | ✅ | — | — | — | — | — | — |
| OpenAI Codex | ✅ | ✅ | — | ✅ | ✅ | — | ✅ | — |
| OpenBitFun | — | ✅ | — | ✅ | — | — | — | — |
| OpenClaw | — | ✅ | — | — | ✅ | — | — | — |
| OpenCode | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | — | — |
| OpenHands | ✅ | ✅ | — | ✅ | — | — | — | — |
| Pi Coding Agent | — | ✅ | — | — | ✅ | — | ✅ | — |
| Pochi | — | ✅ | — | — | — | — | — | — |
| Poolside Pool | — | ✅ | — | — | — | — | — | — |
| Qoder | ✅ | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Qoder CN | ✅ | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Qwen Code | ✅ | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Reasonix | — | ✅ | ✅ | — | ✅ | — | — | — |
| Replit | — | ✅ | — | — | ✅ | — | — | — |
| Roo Code | ✅ | ✅ | ✅ | — | ✅ | — | — | — |
| Rovo Dev CLI (Atlassian) | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Snowflake Cortex Code | — | ✅ | — | ✅ | ✅ | — | — | — |
| Tabnine CLI | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Takt | — | ✅ | ✅ | ✅ | — | — | — | — |
| Theia AI | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Trae | ✅ | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Trae CN | ✅ | ✅ | — | — | — | — | — | — |
| **Universal** | — | — | — | — | ✅ | — | — | — |
| Warp | — | ✅ | — | — | ✅ | — | — | — |
| Windsurf | ✅ | ✅ | ✅ | — | — | — | — | — |
| WorkBuddy | — | ✅ | — | — | — | — | — | — |
| Xum | — | ✅ | — | ✅ | ✅ | — | — | — |
| ZCode | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Zed | — | ✅ | — | — | ✅ | — | — | — |
| Zencoder | — | ✅ | — | — | — | — | — | — |
| Zenflow | — | ✅ | — | — | — | — | — | — |
| Zero | — | ✅ | — | ✅ | ✅ | — | — | — |
| Zoo Code | ✅ | ✅ | ✅ | — | ✅ | — | — | — |
<!-- SUPPORTED_TOOLS_TABLE:END -->

[Directory reference](./docs/reference/supported-tools.md) — source paths, modes, suffixes, and docs links. User mode (`--user`) syncs personal configs into `$HOME`.

---

## Learn more

- [Getting Started](https://lbb00.github.io/ai-rules-sync/guide/getting-started)
- [Core Concepts](https://lbb00.github.io/ai-rules-sync/guide/core-concepts)
- [Multiple Repositories](https://lbb00.github.io/ai-rules-sync/guide/multiple-repos)
- [Formal Verification](https://lbb00.github.io/ai-rules-sync/reference/verification)
- [CLI Reference](https://lbb00.github.io/ai-rules-sync/reference/cli)
- [Configuration](https://lbb00.github.io/ai-rules-sync/reference/configuration)
- [Issues](https://github.com/lbb00/ai-rules-sync/issues) · [npm](https://www.npmjs.com/package/ai-rules-sync)

## License

[Unlicense](./LICENSE)
