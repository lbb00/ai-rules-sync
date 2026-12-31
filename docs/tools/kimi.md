# Kimi Code CLI

| Type | Mode | Default Source Directory | File Suffixes | User-Level (`--user`) | Documentation |
|------|------|--------------------------|---------------|-----------------------|---------------|
| Agents | file | `.kimi/agents/` | `.md` | `~/.kimi/agents/` | [Docs](https://github.com/MoonshotAI/kimi-cli) |
| AGENTS.md | file | `.` (root) | `.md` | `~/.kimi/` | [Docs](https://github.com/MoonshotAI/kimi-cli) |
| Skills | directory | `.kimi/skills/` | - | `~/.kimi/skills/` | [Docs](https://github.com/MoonshotAI/kimi-cli) |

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
