# Qoder

Covers Qoder (`qoder`) and Qoder CN (`qoder-cn`). Both read the same project directories under `.qoder/`; they differ only in the global (`--user`) location.

<!-- AUTO-GENERATED:TOOL_PATHS:qoder START -->
| Type | Subtype | Mode | Project Path | User Path Override | File Suffixes | Docs |
|---|---|---|---|---|---|---|
| Agents | `agents` | file | `.qoder/agents/` | `~/.qoder/agents` | `.md` | [Docs](https://docs.qoder.com) |
| Commands | `commands` | file | `.qoder/commands/` | `~/.qoder/commands` | `.md` | [Docs](https://docs.qoder.com) |
| AGENTS.md | `md` | file | `.` (root) | `~/.qoder` | `.md` | [Docs](https://docs.qoder.com) |
| Rules | `rules` | file | `.qoder/rules/` | `~/.qoder/rules` | `.md` | [Docs](https://docs.qoder.com) |
| Skills | `skills` | directory | `.qoder/skills/` | `~/.qoder/skills` | — | [Docs](https://docs.qoder.com) |
<!-- AUTO-GENERATED:TOOL_PATHS:qoder END -->

## Rules

```bash
ais qoder rules add project-style
ais qoder rules rm project-style
```

## Skills

```bash
ais qoder skills add code-review
ais qoder skills rm code-review
```

## Commands

```bash
ais qoder commands add deploy-docs
ais qoder commands rm deploy-docs
```

## Agents

```bash
ais qoder agents add reviewer
ais qoder agents rm reviewer
```

## AGENTS.md

```bash
# Project-level
ais qoder md add AGENTS                  # → ./AGENTS.md

# User-level
ais qoder md add AGENTS --user           # → ~/.qoder/AGENTS.md
```

## Qoder CN

```bash
# Same project paths, global config under ~/.qoder-cn/
ais qoder-cn skills add code-review
ais qoder-cn rules add project-style
ais qoder-cn commands add deploy-docs
ais qoder-cn agents add reviewer
ais qoder-cn skills add code-review --user   # → ~/.qoder-cn/skills/code-review
ais qoder-cn md add AGENTS --user            # → ~/.qoder-cn/AGENTS.md
```

## Install All

```bash
ais qoder install
```

## Reference

- [Qoder Docs](https://docs.qoder.com)
