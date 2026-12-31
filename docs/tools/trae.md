# Trae

<!-- AUTO-GENERATED:TOOL_PATHS:trae START -->
| Type | Subtype | Mode | Project Path | User Path Override | File Suffixes | Docs |
|---|---|---|---|---|---|---|
| Agents | `agents` | file | `.trae/agents/` | — | `.md` | [Docs](https://docs.trae.ai) |
| Commands | `commands` | file | `.trae/commands/` | — | `.md` | [Docs](https://docs.trae.ai) |
| AGENTS.md | `md` | file | `.` (root) | — | `.md` | [Docs](https://docs.trae.ai) |
| Rules | `rules` | file | `.trae/rules/` | — | `.md` | [Docs](https://docs.trae.ai) |
| Skills | `skills` | directory | `.trae/skills/` | — | — | [Docs](https://docs.trae.ai) |
<!-- AUTO-GENERATED:TOOL_PATHS:trae END -->

## Rules

```bash
ais trae rules add project-rules
ais trae rules rm project-rules
```

## Skills

```bash
ais trae skills add adapter-builder
ais trae skills rm adapter-builder
```

## Agents

```bash
ais trae agents add code-reviewer
ais trae agents rm code-reviewer
```

## Commands

```bash
ais trae commands add deploy-docs
ais trae commands rm deploy-docs
```

## AGENTS.md

```bash
# Project-level: links ./AGENTS.md
ais trae md add AGENTS
ais trae md rm AGENTS
```

## Trae CN

Trae CN uses a separate CLI group, `trae-cn`. Project paths are the same as Trae; the global (`--user`) paths differ.

| Type | Mode | Project Path | User-Level (`--user`) | Documentation |
|------|------|--------------|-----------------------|---------------|
| Rules | file | `.trae/rules/` | `~/.trae-cn/user_rules/` | [Docs](https://docs.trae.cn/ide/rules) |
| Skills | directory | `.trae/skills/` | `~/.trae-cn/skills/` | [Docs](https://www.trae.cn) |

```bash
ais trae-cn rules add project-rules
ais trae-cn skills add adapter-builder

# User-level
ais trae-cn rules add project-rules --user      # → ~/.trae-cn/user_rules/project-rules.md
ais trae-cn skills add adapter-builder --user   # → ~/.trae-cn/skills/adapter-builder
```

## Install All

```bash
ais trae install
ais trae-cn install
```

## Reference

- [Trae Rules Docs](https://docs.trae.ai/ide/rules)
- [Trae Skills Docs](https://docs.trae.ai/ide/skills)
- [Trae Docs](https://docs.trae.ai)
- [Trae CN Rules Docs](https://docs.trae.cn/ide/rules)
