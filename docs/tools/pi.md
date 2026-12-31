# Pi Coding Agent

| Type | Mode | Default Source Directory | File Suffixes | User-Level (`--user`) | Documentation |
|------|------|--------------------------|---------------|-----------------------|---------------|
| AGENTS.md | file | `.` (root) | `.md` | `~/.pi/agent/` | [Docs](https://github.com/earendil-works/pi) |
| Prompts | file | `.pi/prompts/` | `.md` | `~/.pi/agent/prompts/` | [Docs](https://github.com/earendil-works/pi) |
| Skills | directory | `.pi/skills/` | - | `~/.pi/agent/skills/` | [Docs](https://github.com/earendil-works/pi) |

## Skills

```bash
ais pi skills add code-review
ais pi skills rm code-review
```

## Prompts

```bash
ais pi prompts add review-pr
ais pi prompts rm review-pr
```

## AGENTS.md

```bash
# Project-level
ais pi md add AGENTS                     # → ./AGENTS.md

# User-level
ais pi md add AGENTS --user              # → ~/.pi/agent/AGENTS.md
```

## User Mode

```bash
# Pi keeps global assets under ~/.pi/agent/
ais pi skills add code-review --user     # → ~/.pi/agent/skills/code-review
ais pi prompts add review-pr --user      # → ~/.pi/agent/prompts/review-pr.md
```

## Install All

```bash
ais pi install
```

## Reference

- [Pi Coding Agent](https://github.com/earendil-works/pi)
