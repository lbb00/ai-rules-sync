# Qwen Code

| Type | Mode | Default Source Directory | File Suffixes | User-Level (`--user`) | Documentation |
|------|------|--------------------------|---------------|-----------------------|---------------|
| Agents | file | `.qwen/agents/` | `.md` | `~/.qwen/agents/` | [Docs](https://github.com/QwenLM/qwen-code) |
| AGENTS.md | file | `.` (root) | `.md` | `~/.qwen/` | [Docs](https://github.com/QwenLM/qwen-code) |
| Commands | file | `.qwen/commands/` | `.md` | `~/.qwen/commands/` | [Docs](https://github.com/QwenLM/qwen-code) |
| Rules | file | `.qwen/rules/` | `.md` | `~/.qwen/rules/` | [Docs](https://github.com/QwenLM/qwen-code) |
| Skills | directory | `.qwen/skills/` | - | `~/.qwen/skills/` | [Docs](https://github.com/QwenLM/qwen-code) |
| Workflows | file | `.qwen/workflows/` | `.md` | `~/.qwen/workflows/` | [Docs](https://github.com/QwenLM/qwen-code) |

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
