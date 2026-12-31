# Kimi Code CLI

<!-- AUTO-GENERATED:TOOL_PATHS:kimi START -->
| Type | Subtype | Mode | Project Path | User Path Override | File Suffixes | Docs |
|---|---|---|---|---|---|---|
| Agents | `agents` | file | `.kimi/agents/` | `~/.kimi/agents` | `.md` | [Docs](https://github.com/MoonshotAI/kimi-cli) |
| AGENTS.md | `md` | file | `.` (root) | `~/.kimi` | `.md` | [Docs](https://github.com/MoonshotAI/kimi-cli) |
| Skills | `skills` | directory | `.kimi/skills/` | `~/.kimi/skills` | — | [Docs](https://github.com/MoonshotAI/kimi-cli) |
<!-- AUTO-GENERATED:TOOL_PATHS:kimi END -->

## Skills

```bash
ais kimi skills add code-review
ais kimi skills rm code-review
ais kimi skills add code-review --user   # → ~/.kimi/skills/code-review
```

## Agents

```bash
ais kimi agents add reviewer
ais kimi agents rm reviewer
```

## AGENTS.md

```bash
# Project-level
ais kimi md add AGENTS                   # → ./AGENTS.md

# User-level
ais kimi md add AGENTS --user            # → ~/.kimi/AGENTS.md
```

## Install All

```bash
ais kimi install
```

::: info
Kimi Code CLI reads `.kimi/` (not `.kimi-code/`).
:::

## Reference

- [Kimi CLI](https://github.com/MoonshotAI/kimi-cli)
