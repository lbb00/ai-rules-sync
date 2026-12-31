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
  <a href="https://lbb00.github.io/ai-rules-sync/"><strong>Documentation</strong></a> ·
  <a href="./docs/guide/migration.md">0.x → 1.0 Migration</a>
</p>

**AI Rules Sync (`ais`)** installs, composes, updates, and publishes native AI coding assets — skills, rules, commands, agents, prompts, and instruction files — from multiple Git repositories across all your projects and machines.

> **AIS is an asset federation toolkit, not a format converter.** It keeps your native files intact and links them from a local Git cache via symlinks (with cross-platform fallbacks on Windows). Edit once, update everywhere.

---

## Why AIS 1.0?

| Capability | AIS 1.0 | Typical copy/convert tools |
|---|---|---|
| **Live symlinks + cross-platform fallback** | Instant upstream updates; automatic `symlink → junction → copy` fallback on Windows | Copies files — must re-run after every edit |
| **Many repos → many projects** | Compose company, personal, and community repos per project with directory remapping | Single source or single project at a time |
| **Native files, zero lock-in** | Never rewrites or transpiles your skills, rules, or `AGENTS.md` | Converts formats and drops tool-specific fields |
| **AI-Agent native CLI** | `--json`, `--dry-run`, `--no-input`, exit codes `0`–`4`, `ais schema`, `ais skill` | Human-only interactive prompts |
| **Extensible & verified** | Lightweight ESM plugins (`ai-rules-sync/plugin`), TLA+/TLC + Lean 4 + fuzzing + drift guards | Ad-hoc scripts without formal invariants |
| **84 verified tools / 241 adapters** | Strictly A–Z; every adapter path audited against first-party source or docs | Partial or unverified tool coverage |

---

## 30-Second Quick Start

### 1. Install

```bash
npm install -g ai-rules-sync
```

macOS via Homebrew:

```bash
brew tap lbb00/ai-rules-sync https://github.com/lbb00/ai-rules-sync
brew install ais
```

Verify and optionally enable shell completion:

```bash
ais --version
ais env
ais completion install
```

### 2. Core Workflows

**Link assets into a project**

```bash
cd your-project
ais cursor rules add react -t https://github.com/your-org/rules-repo.git

# After the first add, -t is remembered automatically
ais cursor rules add vue
ais claude skills add code-review
ais copilot instructions add coding-standards
```

**Broadcast one asset across multiple tools or a saved profile**

```bash
ais skills add code-review --tools claude,codex,cursor
ais config profile set personal --tools claude,pi,codex
ais skills add code-review --profile personal --global
```

**Restore for teammates, CI, or a new machine**

```bash
ais install            # restores from ai-rules-sync.json
ais install --global   # restores personal ~/.config/ai-rules-sync/user.json
```

**Publish local assets back to a rules repository**

```bash
ais cursor rules import my-custom-rule
ais cursor rules import my-custom-rule --push
```

---

## How It Works

1. **Clone** — Git repositories are cached under `~/.config/ai-rules-sync/repos/` (respecting `AIS_CONFIG_HOME` / `XDG_CONFIG_HOME`).
2. **Compose** — Projects declare which assets to pull from which repositories in layered JSON config files.
3. **Link** — Projects link directly into the cache via symlinks (or a configured `--link-mode`).
4. **Update** — Running `ais update` pulls upstream Git changes so every linked workspace sees updates immediately.

| Config File | Scope | Committed to Git |
|---|---|---|
| `ai-rules-sync.json` | Shared, per-project | Yes |
| `ai-rules-sync.local.json` | Private, per-project | No (auto-gitignored) |
| `user.json` (`~/.config/ai-rules-sync/`) | Personal, per-machine (`--global` / `--user`) | Optional (dotfiles) |

| Command Pattern | Role |
|---|---|
| `ais <tool> <subtype> add <name>` | Link a single asset from a repository into this project (or `--global`) |
| `ais <subtype> add <name> --tools ...` | Broadcast an asset across multiple tools or a named `--profile` |
| `ais <tool> <subtype> import <name>` | Copy a local asset into the rules repo and replace it with a managed link |
| `ais install [--global]` | Idempotently recreate all configured links from config |
| `ais doctor [--user] [--remote]` | Audit link health, conflicts, and upstream sync status |

---

## AI-Agent Native CLI

`ais` is designed to be operated reliably by AI coding agents and CI pipelines as well as humans.

- **`--json`** — emits structured JSON on `stdout` (including errors) and routes incidental logs to `stderr`; implies `--no-input`.
- **`--dry-run`** — previews every mutating command without touching disk; combined with `--json`, returns the exact `actions` plan.
- **`--no-input` / `--non-interactive`** — never hangs on TTY prompts; interactive-only flags fail fast with exit code `2` (`NEEDS_INPUT`), and Git subprocesses run with `GIT_TERMINAL_PROMPT=0`.
- **Idempotent** — re-running `add`, `init`, or `install` when already in sync is a clean no-op (`changed: false`, exit `0`).
- **Self-describing** — `ais schema [command...]` (alias `ais --help --json`) exposes the live command tree, tools (A–Z), and config schemas; `ais skill` prints or installs the bundled agent skill.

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

Full guide: [AI Agents & Automation](./docs/guide/ai-agents.md).

---

## Cross-Platform Link Modes (`--link-mode`)

The underlying `dotany` engine supports per-target link strategies via `--link-mode <auto|symlink|junction|hardlink|copy>` on `add`, `add-all`, `install`, and `import` (persisted as `linkMode` in `ai-rules-sync.json`):

<!-- AUTO-GENERATED:LINK_MODES_EN START -->
| Value | Behavior |
|---|---|
| `auto` *(default)* | `symlink` → `junction` (Windows directories) → `copy` (files & directories) |
| `symlink` | Symbolic link only |
| `junction` | Windows directory junction only (directories) |
| `hardlink` | Explicit opt-in hardlink (files only; tracked by inode `(dev, ino)`, never false-conflicted by upstream source edits) |
| `copy` | Independent copy with canonical SHA-256 fingerprint stored in `~/.ais/state/<project-hash>.json` (protects user-modified copies) |
<!-- AUTO-GENERATED:LINK_MODES_EN END -->

```bash
ais cursor rules add react --link-mode copy
ais install --link-mode auto
```

Full guide: [Cross-Platform & Link Modes](./docs/guide/link-modes.md).

---

## Lightweight ESM Plugins

Extend AIS 1.0 with lightweight ESM plugins (`import { definePlugin } from 'ai-rules-sync/plugin'`) to register **custom declarative Tool Adapters** and **JS lifecycle hooks** (`before*` / `after*` on `add`, `remove`, `install`, `update`, and `import`).

- **Default-deny trust boundary**: plugins declared in a repository's `ai-rules-sync.json` are **never imported automatically**. Pass `--allow-plugins`, set `AIS_ALLOW_PLUGINS=1`, or persist per-project trust with `ais plugin trust <specifier>`.
- **Deterministic debugging**: disable all plugins at any time with `--no-plugins`, or inspect active/skipped plugins with `ais plugin list --json`.

Full guide: [ESM Plugins](./docs/guide/plugins.md).

---

## Formal Verification & Drift Guards

The 1.0 sync engine is verified across three complementary layers and protected by mechanical Model ↔ Code ↔ Docs drift guards in CI:

<!-- AUTO-GENERATED:VERIFICATION_SUMMARY_EN START -->
| Layer | Location | Result |
|---|---|---|
| Property-based & stateful fuzzing (`fast-check` + Vitest) | [`src/__tests__/fuzz/`](./src/__tests__/fuzz) | 3 fuzz suites (18 tests); 67 Vitest files / 541 tests total |
| TLA+ / TLC model checking | [`SyncEngine.tla`](./verification/tla/SyncEngine.tla) & [`DotfileAnySync.tla`](./verification/tla/DotfileAnySync.tla) | `SyncEngine`: 166,718 states (31,519 distinct), 6 invariants; `DotfileAnySync`: 1,641,081 states (243,800 distinct), 10 invariants — 0 violations |
| Lean 4 machine-checked proofs | [`verification/lean/`](./verification/lean) | 39 theorems, 0 `sorry` (Lean v4.14.0) |
| First-party adapter source audit | [`verification/tool-source-audit.md`](./verification/tool-source-audit.md) | 84 tools / 241 adapters checked against tool source, packages, or official docs |
<!-- AUTO-GENERATED:VERIFICATION_SUMMARY_EN END -->

```bash
npm run test:fuzz     # fast-check property & stateful fuzz tests
npm run verify:tla    # TLC model checking (Java + tla2tools.jar)
npm run verify:lean   # Lean 4 lake build (0 sorry)
npm run check:drift   # architecture, model conformance, traceability, and docs checks
```

Details: [Formal Verification & Drift Guards](./docs/reference/verification.md) · [Architecture & Security](./docs/reference/architecture.md) · [`verification/README.md`](./verification/README.md).

---

## Supported Tools (A–Z)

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

Full paths, modes, and file suffixes: [Supported Tools Reference](./docs/reference/supported-tools.md).

---

## Documentation

- [Getting Started](https://lbb00.github.io/ai-rules-sync/guide/getting-started) · [Core Concepts](https://lbb00.github.io/ai-rules-sync/guide/core-concepts)
- [AI Agents & Automation](https://lbb00.github.io/ai-rules-sync/guide/ai-agents) · [Cross-Platform & Link Modes](https://lbb00.github.io/ai-rules-sync/guide/link-modes) · [ESM Plugins](https://lbb00.github.io/ai-rules-sync/guide/plugins)
- [Migrating from 0.x to 1.0](https://lbb00.github.io/ai-rules-sync/guide/migration) · [Troubleshooting & FAQ](https://lbb00.github.io/ai-rules-sync/guide/troubleshooting)
- [CLI Reference](https://lbb00.github.io/ai-rules-sync/reference/cli) · [Configuration](https://lbb00.github.io/ai-rules-sync/reference/configuration) · [Formal Verification](https://lbb00.github.io/ai-rules-sync/reference/verification) · [Architecture & Security](https://lbb00.github.io/ai-rules-sync/reference/architecture)
- [Issues](https://github.com/lbb00/ai-rules-sync/issues) · [npm](https://www.npmjs.com/package/ai-rules-sync)

## License

[Unlicense](./LICENSE)
