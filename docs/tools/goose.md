# Goose

| Type | Mode | Default Source Directory | File Suffixes | User-Level (`--user`) | Documentation |
|------|------|--------------------------|---------------|-----------------------|---------------|
| Agents | file | `.goose/agents/` | `.md` | `~/.config/goose/agents/` | [Docs](https://goose-docs.ai) |
| Commands (recipes) | file | `.goose/recipes/` | `.md` | `~/.config/goose/recipes/` | [Docs](https://goose-docs.ai) |
| Rules | file | `.` (root) | `.goosehints`, `.md` | `~/.config/goose/` | [Docs](https://goose-docs.ai) |
| Skills | directory | `.goose/skills/` | - | `~/.config/goose/skills/` | [Docs](https://goose-docs.ai) |

## Rules

```bash
# .goosehints or .md files at the project root
ais goose rules add .goosehints
ais goose rules rm .goosehints
```

## Skills

```bash
ais goose skills add code-review
ais goose skills rm code-review
```

## Commands (recipes)

```bash
ais goose commands add release-recipe
ais goose commands rm release-recipe
```

## Agents

```bash
ais goose agents add reviewer
ais goose agents rm reviewer
```

## User Mode

```bash
# Goose uses the XDG path ~/.config/goose/
ais goose skills add code-review --user      # → ~/.config/goose/skills/code-review
ais goose commands add release-recipe --user # → ~/.config/goose/recipes/release-recipe.md
ais goose agents add reviewer --user         # → ~/.config/goose/agents/reviewer.md
ais goose rules add .goosehints --user       # → ~/.config/goose/.goosehints
```

## Install All

```bash
ais goose install
```

## Reference

- [Goose Docs](https://goose-docs.ai)
