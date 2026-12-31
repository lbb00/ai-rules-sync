# Cursor

<!-- AUTO-GENERATED:TOOL_PATHS:cursor START -->
| Type | Subtype | Mode | Project Path | User Path Override | File Suffixes | Docs |
|---|---|---|---|---|---|---|
| Agents | `agents` | file | `.cursor/agents/` | — | `.md` | [Docs](https://cursor.com/docs) |
| Commands | `commands` | file | `.cursor/commands/` | — | `.md` | [Docs](https://cursor.com/docs) |
| Rules | `rules` | hybrid | `.cursor/rules/` | — | `.mdc`, `.md` | [Docs](https://cursor.com/docs) |
| Skills | `skills` | directory | `.cursor/skills/` | — | — | [Docs](https://cursor.com/docs) |
<!-- AUTO-GENERATED:TOOL_PATHS:cursor END -->

## Rules (Hybrid Mode)

Cursor rules support both file and directory linking.

```bash
# Add a .mdc file
ais cursor rules add react
ais cursor rules add coding-standards.mdc

# Add a .md file
ais cursor rules add readme.md

# Add a rule directory
ais cursor rules add my-rule-dir

# Remove
ais cursor rules rm react
```

## Commands

```bash
ais cursor commands add deploy-docs
ais cursor commands rm deploy-docs
```

## Skills

```bash
# Add skill (directory)
ais cursor skills add code-review
ais cursor skills rm code-review
```

## Subagents

```bash
# Add subagent (directory)
ais cursor agents add code-analyzer
ais cursor agents rm code-analyzer
```

## Import

```bash
ais cursor rules import my-custom-rule
ais cursor rules import my-rule -m "Add custom rule"
ais cursor rules import my-rule --push
ais cursor rules import my-rule --force
```

## Install All

```bash
ais cursor install
ais cursor add-all
ais cursor rules add-all
```

## Reference

- [Cursor Rules Docs](https://cursor.com/docs/context/rules)
- [Cursor Commands Docs](https://cursor.com/docs/context/commands)
- [Cursor Skills Docs](https://cursor.com/docs/context/skills)
- [Cursor Subagents Docs](https://cursor.com/docs/context/subagents)
