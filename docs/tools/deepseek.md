# DeepSeek Harness (`dsh`)

DeepSeek Harness. The CLI group is `dsh`; `deepseek` is also accepted as the tool name.

<!-- AUTO-GENERATED:TOOL_PATHS:deepseek START -->
| Type | Subtype | Mode | Project Path | User Path Override | File Suffixes | Docs |
|---|---|---|---|---|---|---|
| AGENTS.md | `md` | file | `.` (root) | `~/.dsh` | `.md` | [Docs](https://github.com/deepseek-ai/deepseek-harness) |
| Skills | `skills` | hybrid | `.dsh/skills/` | `~/.dsh/skills` | `.md` | [Docs](https://github.com/deepseek-ai/deepseek-harness) |
<!-- AUTO-GENERATED:TOOL_PATHS:deepseek END -->

## Skills

```bash
# Directory bundles (<name>/SKILL.md) and flat <name>.md files both work
ais dsh skills add code-review
ais dsh skills rm code-review

# User-level
ais dsh skills add code-review --user    # → ~/.dsh/skills/code-review
```

## AGENTS.md

```bash
# Project-level: links ./AGENTS.md (source lives in .dsh/ of the rules repo)
ais dsh md add AGENTS

# User-level
ais dsh md add AGENTS --user             # → ~/.dsh/AGENTS.md
```

## Install All

```bash
ais dsh install
```

::: info
Skills use hybrid mode: both `<name>/SKILL.md` directory bundles and flat `<name>.md` files are linked into `.dsh/skills/`.
:::

## Reference

- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)
