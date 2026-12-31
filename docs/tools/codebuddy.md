# CodeBuddy

<!-- AUTO-GENERATED:TOOL_PATHS:codebuddy START -->
| Type | Subtype | Mode | Project Path | User Path Override | File Suffixes | Docs |
|---|---|---|---|---|---|---|
| Agents | `agents` | file | `.codebuddy/agents/` | — | `.md` | [Docs](https://copilot.tencent.com/) |
| Commands | `commands` | file | `.codebuddy/commands/` | — | `.md` | [Docs](https://copilot.tencent.com/) |
| AGENTS.md | `md` | file | `.codebuddy/` | `~/.codebuddy` | `.md` | [Docs](https://copilot.tencent.com/) |
| Rules | `rules` | file | `.codebuddy/rules/` | — | `.md` | [Docs](https://copilot.tencent.com/) |
| Skills | `skills` | directory | `.codebuddy/skills/` | — | — | [Docs](https://copilot.tencent.com/) |
| Workflows | `workflows` | file | `.codebuddy/workflows/` | — | `.md` | [Docs](https://copilot.tencent.com/) |
<!-- AUTO-GENERATED:TOOL_PATHS:codebuddy END -->

## Rules

```bash
ais codebuddy rules add project-style
ais codebuddy rules rm project-style
```

## Skills

```bash
ais codebuddy skills add code-review
ais codebuddy skills rm code-review
```

## Commands

```bash
ais codebuddy commands add deploy-docs
ais codebuddy commands rm deploy-docs
```

## Agents

```bash
ais codebuddy agents add code-reviewer
ais codebuddy agents rm code-reviewer
```

## Workflows

```bash
ais codebuddy workflows add release
ais codebuddy workflows rm release
```

## CODEBUDDY.md

```bash
# Project-level
ais codebuddy md add CODEBUDDY

# User-level (personal config)
ais codebuddy md add CODEBUDDY --user    # → ~/.codebuddy/CODEBUDDY.md
```

## Install All

```bash
ais codebuddy install
```

## Reference

- [CodeBuddy](https://copilot.tencent.com/)
