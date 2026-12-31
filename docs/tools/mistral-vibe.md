# Mistral Vibe

| Type | Mode | Default Source Directory | File Suffixes | User-Level (`--user`) | Documentation |
|------|------|--------------------------|---------------|-----------------------|---------------|
| Agents | file | `.vibe/agents/` | `.md` | `~/.vibe/agents/` | [Docs](https://github.com/mistralai/mistral-vibe) |
| Prompts | file | `.vibe/prompts/` | `.md` | `~/.vibe/prompts/` | [Docs](https://github.com/mistralai/mistral-vibe) |
| Skills | directory | `.vibe/skills/` | - | `~/.vibe/skills/` | [Docs](https://github.com/mistralai/mistral-vibe) |

## Skills

```bash
ais mistral-vibe skills add code-review
ais mistral-vibe skills rm code-review
```

## Agents

```bash
ais mistral-vibe agents add reviewer
ais mistral-vibe agents rm reviewer
```

## Prompts

```bash
ais mistral-vibe prompts add review-pr
ais mistral-vibe prompts rm review-pr
```

## User Mode

```bash
ais mistral-vibe skills add code-review --user   # → ~/.vibe/skills/code-review
```

## Install All

```bash
ais mistral-vibe install
```

## Reference

- [Mistral Vibe](https://github.com/mistralai/mistral-vibe)
