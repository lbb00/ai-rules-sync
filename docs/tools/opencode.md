# OpenCode

<!-- AUTO-GENERATED:TOOL_PATHS:opencode START -->
| Type | Subtype | Mode | Project Path | User Path Override | File Suffixes | Docs |
|---|---|---|---|---|---|---|
| Agents | `agents` | file | `.opencode/agents/` | `~/.config/opencode/agents` | `.md` | [Docs](https://opencode.ai/docs) |
| Commands | `commands` | file | `.opencode/commands/` | `~/.config/opencode/commands` | `.md` | [Docs](https://opencode.ai/docs) |
| AGENTS.md | `md` | file | `.` (root) | `~/.config/opencode` | `.md` | [Docs](https://opencode.ai/docs) |
| Rules | `rules` | file | `.opencode/rules/` | `~/.config/opencode/rules` | `.md` | [Docs](https://opencode.ai/docs) |
| Skills | `skills` | directory | `.opencode/skills/` | `~/.config/opencode/skills` | — | [Docs](https://opencode.ai/docs) |
| Tools | `tools` | file | `.opencode/tools/` | `~/.config/opencode/tools` | `.ts`, `.js` | [Docs](https://opencode.ai/docs) |
<!-- AUTO-GENERATED:TOOL_PATHS:opencode END -->

## Commands

```bash
ais opencode commands add build-optimizer
ais opencode commands rm build-optimizer
```

## Skills

```bash
ais opencode skills add refactor-helper
ais opencode skills rm refactor-helper
```

## Agents

```bash
ais opencode agents add code-reviewer
ais opencode agents rm code-reviewer
```

## Tools

```bash
ais opencode tools add project-analyzer
ais opencode tools rm project-analyzer
```

## AGENTS.md

```bash
# Project-level: links ./AGENTS.md
ais opencode md add AGENTS

# User-level
ais opencode md add AGENTS --user    # → ~/.config/opencode/AGENTS.md
```

## User Mode

```bash
# OpenCode uses XDG path: ~/.config/opencode/
ais opencode commands add my-cmd --user    # → ~/.config/opencode/commands/my-cmd.md
ais opencode skills add my-skill --user    # → ~/.config/opencode/skills/my-skill
```

## Install All

```bash
ais opencode install
```

## Reference

- [OpenCode Commands Docs](https://opencode.ai/docs/commands/)
- [OpenCode Skills Docs](https://opencode.ai/docs/skills/)
- [OpenCode Agents Docs](https://opencode.ai/docs/agents/)
- [OpenCode Tools Docs](https://opencode.ai/docs/tools/)
