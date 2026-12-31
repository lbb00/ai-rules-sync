# Claude Code

<!-- AUTO-GENERATED:TOOL_PATHS:claude START -->
| Type | Subtype | Mode | Project Path | User Path Override | File Suffixes | Docs |
|---|---|---|---|---|---|---|
| Agents | `agents` | file | `.claude/agents/` | — | `.md` | [Docs](https://code.claude.com/docs) |
| Commands | `commands` | file | `.claude/commands/` | `~/.claude/commands` | `.md` | [Docs](https://code.claude.com/docs) |
| AGENTS.md | `md` | file | `.claude/` | — | `.md` | [Docs](https://code.claude.com/docs) |
| Rules | `rules` | file | `.claude/rules/` | — | `.md` | [Docs](https://code.claude.com/docs) |
| Skills | `skills` | directory | `.claude/skills/` | — | — | [Docs](https://code.claude.com/docs) |
| Workflows | `workflows` | file | `.claude/workflows/` | `~/.claude/workflows` | `.md` | [Docs](https://code.claude.com/docs) |
<!-- AUTO-GENERATED:TOOL_PATHS:claude END -->

## Rules

```bash
ais claude rules add general
ais claude rules rm general
```

## Skills

```bash
ais claude skills add code-review
ais claude skills rm code-review
```

## Subagents

```bash
ais claude agents add debugger
ais claude agents rm debugger
```

## Commands

```bash
ais claude commands add deploy-docs
ais claude commands rm deploy-docs

# User-level
ais claude commands add deploy-docs --user   # → ~/.claude/commands/deploy-docs.md
```

## Workflows

```bash
ais claude workflows add release
ais claude workflows rm release

# User-level
ais claude workflows add release --user      # → ~/.claude/workflows/release.md
```

## CLAUDE.md

```bash
# Project-level
ais claude md add CLAUDE

# User-level (personal config)
ais claude md add CLAUDE --user           # → ~/.claude/CLAUDE.md
ais claude md rm CLAUDE --user
```

## Install All

```bash
ais claude install
```

## Reference

- [Claude Code Rules Docs](https://code.claude.com/docs/en/memory)
- [Claude Code Skills Docs](https://code.claude.com/docs/en/skills)
- [Claude Code Subagents Docs](https://code.claude.com/docs/en/sub-agents)
- [CLAUDE.md Docs](https://docs.anthropic.com/en/docs/claude-code/memory)
