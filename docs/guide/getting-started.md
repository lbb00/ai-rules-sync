# Getting Started

Get up and running with AIS 1.0 in 30 seconds.

## Installation

### Via npm (Recommended)

```bash
npm install -g ai-rules-sync
```

### Via Homebrew (macOS)

```bash
brew tap lbb00/ai-rules-sync https://github.com/lbb00/ai-rules-sync
brew install ais
```

### Verify & Shell Completion

```bash
ais --version
ais env
ais completion install    # optional: bash / zsh / fish tab completion
```

## 30-Second Quick Start

### 1. Project Setup (Single Tool)

```bash
cd your-project
ais cursor rules add react -t https://github.com/your-org/rules-repo.git

# After the first add, -t is remembered automatically
ais cursor rules add vue
ais claude skills add code-review
ais copilot instructions add coding-standards
```

This creates symlinks into the local Git cache and records the entries in `ai-rules-sync.json`.

### 2. Broadcast Across Multiple Tools

Share one skill, rule, command, or agent across several AI tools in a single command:

```bash
ais skills add code-review --tools claude,codex,cursor
```

### 3. Global / User-Level Setup (`--global` & Profiles)

Save your favorite tools into a named profile and sync personal assets into `$HOME`:

```bash
ais config profile set personal --tools claude,pi,codex
ais skills add code-review --profile personal --global

# On a new machine, restore every personal link in one command:
ais install --global
```

### 4. Join a Team Project or CI

When a repository already commits `ai-rules-sync.json`, restore all links idempotently:

```bash
git clone https://github.com/your-org/your-project.git
cd your-project
ais install
ais doctor
```

### 5. Publish Local Assets Back to a Rules Repository

```bash
ais init my-rules
ais cursor rules import my-custom-rule
ais cursor rules import my-custom-rule --push
```

## What's Next?

- [Core Concepts](/guide/core-concepts) — layered configs, cache layout, and asset subtypes
- [AI Agents & Automation](/guide/ai-agents) — `--json`, `--dry-run`, exit codes `0`–`4`, `ais schema`, `ais skill`
- [Cross-Platform & Link Modes](/guide/link-modes) — `--link-mode` fallback on Windows and SHA-256 copy protection
- [ESM Plugins](/guide/plugins) — custom Tool Adapters and lifecycle hooks
- [Supported Tools](/reference/supported-tools) — all 84 tools / 241 adapters (A–Z)
