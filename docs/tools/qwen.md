# Qwen Code

<!-- AUTO-GENERATED:TOOL_PATHS:qwen START -->
| Type | Subtype | Mode | Project Path | User Path Override | File Suffixes | Docs |
|---|---|---|---|---|---|---|
| Agents | `agents` | file | `.qwen/agents/` | — | `.md` | [Docs](https://github.com/QwenLM/qwen-code) |
| Commands | `commands` | file | `.qwen/commands/` | — | `.md` | [Docs](https://github.com/QwenLM/qwen-code) |
| AGENTS.md | `md` | file | `.` (root) | `~/.qwen` | `.md` | [Docs](https://github.com/QwenLM/qwen-code) |
| Rules | `rules` | file | `.qwen/rules/` | — | `.md` | [Docs](https://github.com/QwenLM/qwen-code) |
| Skills | `skills` | directory | `.qwen/skills/` | — | — | [Docs](https://github.com/QwenLM/qwen-code) |
| Workflows | `workflows` | file | `.qwen/workflows/` | `~/.qwen/workflows` | `.md` | [Docs](https://github.com/QwenLM/qwen-code) |
<!-- AUTO-GENERATED:TOOL_PATHS:qwen END -->

## Rules

```bash
ais qwen rules add project-style
ais qwen rules rm project-style
```

## Skills

```bash
ais qwen skills add code-review
ais qwen skills rm code-review
```

## Commands

```bash
ais qwen commands add deploy-docs
ais qwen commands rm deploy-docs
```

## Agents

```bash
ais qwen agents add reviewer
ais qwen agents rm reviewer
```

## Workflows

```bash
ais qwen workflows add release
ais qwen workflows rm release
ais qwen workflows add release --user    # → ~/.qwen/workflows/release.md
```

## AGENTS.md

```bash
# Project-level
ais qwen md add AGENTS                   # → ./AGENTS.md

# User-level
ais qwen md add AGENTS --user            # → ~/.qwen/AGENTS.md
```

## Install All

```bash
ais qwen install
```

## Reference

- [Qwen Code](https://github.com/QwenLM/qwen-code)
