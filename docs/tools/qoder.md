# Qoder

Covers Qoder (`qoder`) and Qoder CN (`qoder-cn`). Both read the same project directories under `.qoder/`; they differ only in the global (`--user`) location.

| Type | Mode | Default Source Directory | File Suffixes | User-Level (`--user`) | Documentation |
|------|------|--------------------------|---------------|-----------------------|---------------|
| Agents | file | `.qoder/agents/` | `.md` | `~/.qoder/agents/` · CN: `~/.qoder-cn/agents/` | [Docs](https://docs.qoder.com) |
| AGENTS.md | file | `.` (root) | `.md` | `~/.qoder/` · CN: `~/.qoder-cn/` | [Docs](https://docs.qoder.com) |
| Commands | file | `.qoder/commands/` | `.md` | `~/.qoder/commands/` · CN: `~/.qoder-cn/commands/` | [Docs](https://docs.qoder.com) |
| Rules | file | `.qoder/rules/` | `.md` | `~/.qoder/rules/` · CN: `~/.qoder-cn/rules/` | [Docs](https://docs.qoder.com) |
| Skills | directory | `.qoder/skills/` | - | `~/.qoder/skills/` · CN: `~/.qoder-cn/skills/` | [Docs](https://docs.qoder.com) |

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
