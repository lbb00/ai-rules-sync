# Kiro

<!-- AUTO-GENERATED:TOOL_PATHS:kiro START -->
| Type | Subtype | Mode | Project Path | User Path Override | File Suffixes | Docs |
|---|---|---|---|---|---|---|
| Agents | `agents` | file | `.kiro/agents/` | `~/.kiro/agents` | `.md` | [Docs](https://kiro.dev/docs) |
| Prompts | `prompts` | file | `.kiro/prompts/` | `~/.kiro/prompts` | `.md` | [Docs](https://kiro.dev/docs) |
| Rules | `rules` | file | `.kiro/steering/` | `~/.kiro/steering` | `.md` | [Docs](https://kiro.dev/docs) |
| Skills | `skills` | directory | `.kiro/skills/` | `~/.kiro/skills` | — | [Docs](https://kiro.dev/docs) |
<!-- AUTO-GENERATED:TOOL_PATHS:kiro END -->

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
