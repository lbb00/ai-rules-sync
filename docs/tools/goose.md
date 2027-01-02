# Goose

<!-- AUTO-GENERATED:TOOL_PATHS:goose START -->
| Type | Subtype | Mode | Project Path | User Path Override | File Suffixes | Docs |
|---|---|---|---|---|---|---|
| Agents | `agents` | file | `.goose/agents/` | `~/.config/goose/agents` | `.md` | [Docs](https://goose-docs.ai) |
| Commands | `commands` | file | `.goose/recipes/` | `~/.config/goose/recipes` | `.md` | [Docs](https://goose-docs.ai) |
| Rules | `rules` | file | `.` (root) | `~/.config/goose` | `.goosehints`, `.md` | [Docs](https://goose-docs.ai) |
| Skills | `skills` | directory | `.goose/skills/` | `~/.config/goose/skills` | — | [Docs](https://goose-docs.ai) |
<!-- AUTO-GENERATED:TOOL_PATHS:goose END -->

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
