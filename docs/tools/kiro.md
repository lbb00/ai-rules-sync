# Kiro

| Type | Mode | Default Source Directory | File Suffixes | User-Level (`--user`) | Documentation |
|------|------|--------------------------|---------------|-----------------------|---------------|
| Agents | file | `.kiro/agents/` | `.md` | `~/.kiro/agents/` | [Docs](https://kiro.dev/docs) |
| Prompts | file | `.kiro/prompts/` | `.md` | `~/.kiro/prompts/` | [Docs](https://kiro.dev/docs) |
| Rules (steering) | file | `.kiro/steering/` | `.md` | `~/.kiro/steering/` | [Docs](https://kiro.dev/docs) |
| Skills | directory | `.kiro/skills/` | - | `~/.kiro/skills/` | [Docs](https://kiro.dev/docs) |

## Rules (steering)

```bash
ais kiro rules add project-style         # → .kiro/steering/project-style.md
ais kiro rules rm project-style
```

## Skills

```bash
ais kiro skills add code-review
ais kiro skills rm code-review
```

## Agents

```bash
ais kiro agents add reviewer
ais kiro agents rm reviewer
```

## Prompts

```bash
ais kiro prompts add review-pr
ais kiro prompts rm review-pr
```

## User Mode

```bash
ais kiro skills add code-review --user   # → ~/.kiro/skills/code-review
ais kiro rules add project-style --user  # → ~/.kiro/steering/project-style.md
```

## Install All

```bash
ais kiro install
```

## Reference

- [Kiro Docs](https://kiro.dev/docs)
