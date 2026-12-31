# Codex

<!-- AUTO-GENERATED:TOOL_PATHS:codex START -->
| Type | Subtype | Mode | Project Path | User Path Override | File Suffixes | Docs |
|---|---|---|---|---|---|---|
| Agents | `agents` | file | `.codex/agents/` | — | `.toml` | [Docs](https://developers.openai.com/codex) |
| AGENTS.md | `md` | file | `.codex/` | — | `.md` | [Docs](https://developers.openai.com/codex) |
| Prompts | `prompts` | file | `.codex/prompts/` | `~/.codex/prompts` | `.md` | [Docs](https://developers.openai.com/codex) |
| Rules | `rules` | file | `.codex/rules/` | — | `.rules` | [Docs](https://developers.openai.com/codex) |
| Skills | `skills` | directory | `.agents/skills/` | — | — | [Docs](https://developers.openai.com/codex) |
<!-- AUTO-GENERATED:TOOL_PATHS:codex END -->

## Rules

```bash
# Starlark syntax for sandbox control
ais codex rules add default
ais codex rules rm default
```

## Skills

```bash
ais codex skills add code-assistant
ais codex skills rm code-assistant
```

::: info
Codex skills use `.agents/skills/` (not `.codex/skills/`) per OpenAI documentation.
:::

## Agents

```bash
ais codex agents add code-reviewer
ais codex agents rm code-reviewer
```

## Prompts

```bash
ais codex prompts add review-pr
ais codex prompts rm review-pr

# User-level
ais codex prompts add review-pr --user   # → ~/.codex/prompts/review-pr.md
```

## AGENTS.md

```bash
# Project-level
ais codex md add AGENTS

# User-level
ais codex md add AGENTS --user    # → ~/.codex/AGENTS.md
```

## Import

```bash
ais codex rules import my-sandbox-rules
ais codex skills import my-helper-skill
```

## Install All

```bash
ais codex install
```

## Reference

- [Codex Rules Docs](https://developers.openai.com/codex/rules)
- [Codex Skills Docs](https://developers.openai.com/codex/skills)
- [Codex Docs](https://developers.openai.com/codex)
