# Antigravity CLI (`agy`)

Google Antigravity CLI. The CLI group is `agy`; `antigravity-cli` is also accepted as the tool name.

<!-- AUTO-GENERATED:TOOL_PATHS:antigravity-cli START -->
| Type | Subtype | Mode | Project Path | User Path Override | File Suffixes | Docs |
|---|---|---|---|---|---|---|
| Agents | `agents` | file | `.agents/agents/` | `~/.gemini/config/agents` | `.md` | [Docs](https://antigravity.google/docs/customization-discovery.md) |
| Rules | `rules` | file | `.agents/rules/` | `~/.gemini/config/rules` | `.md` | [Docs](https://antigravity.google/docs) |
| Skills | `skills` | directory | `.agents/skills/` | `~/.gemini/config/skills` | — | [Docs](https://antigravity.google/docs) |
| Workflows | `workflows` | file | `.agents/workflows/` | — | `.md` | [Docs](https://antigravity.google/docs) |
<!-- AUTO-GENERATED:TOOL_PATHS:antigravity-cli END -->

## Agents

```bash
ais agy agents add reviewer
ais agy agents rm reviewer
```

## Rules

```bash
ais agy rules add project-style
ais agy rules rm project-style
```

## Skills

```bash
ais agy skills add code-review
ais agy skills rm code-review
```

## Workflows

```bash
ais agy workflows add release-check
ais agy workflows rm release-check
```

## User Mode

```bash
# Global config lives under ~/.gemini/config/
ais agy skills add code-review --user    # → ~/.gemini/config/skills/code-review
ais agy rules add project-style --user   # → ~/.gemini/config/rules/project-style.md
ais agy agents add reviewer --user       # → ~/.gemini/config/agents/reviewer.md
ais agy workflows add release-check --user  # → ~/.agents/workflows/release-check.md
```

## Install All

```bash
ais agy install
```

::: info
Workflows have no separate global directory: with `--user` they link into `~/.agents/workflows/`.
:::

## Reference

- [Antigravity Customization Discovery](https://antigravity.google/docs/customization-discovery.md)
- [Antigravity Docs](https://antigravity.google/docs)
