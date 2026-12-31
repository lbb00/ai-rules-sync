# Warp

<!-- AUTO-GENERATED:TOOL_PATHS:warp START -->
| Type | Subtype | Mode | Project Path | User Path Override | File Suffixes | Docs |
|---|---|---|---|---|---|---|
| AGENTS.md | `md` | file | `.` (root) | — | `.md` | [Docs](https://docs.warp.dev) |
| Skills | `skills` | directory | `.agents/skills/` | — | — | [Docs](https://docs.warp.dev) |
<!-- AUTO-GENERATED:TOOL_PATHS:warp END -->

## WARP.md

```bash
# Project-level: links ./WARP.md
ais warp md add WARP
ais warp md rm WARP
```

Warp also reads the [AGENTS.md standard](https://agents.md/). To share one `AGENTS.md` instead, use the `agents-md` commands:

```bash
# Add AGENTS.md from repo root
ais agents-md file add .

# Add directory-specific rules
ais agents-md file add src

# Remove
ais agents-md file rm .
```

## Skills

```bash
ais warp skills add my-skill
ais warp skills rm my-skill
ais warp skills install
```

## Install All

```bash
ais warp install
```

## Reference

- [Warp Rules Docs](https://docs.warp.dev/agent-platform/capabilities/rules)
- [Warp Skills Docs](https://docs.warp.dev/agent-platform/capabilities/skills)
