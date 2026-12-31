# OpenCode

| Type | Mode | Default Source Directory | File Suffixes | User-Level (`--user`) | Documentation |
|------|------|--------------------------|---------------|-----------------------|---------------|
| Commands | file | `.opencode/commands/` | `.md` | `~/.config/opencode/commands/` | [Docs](https://opencode.ai/docs/commands/) |
| Skills | directory | `.opencode/skills/` | - | `~/.config/opencode/skills/` | [Docs](https://opencode.ai/docs/skills/) |
| Agents | file | `.opencode/agents/` | `.md` | `~/.config/opencode/agents/` | [Docs](https://opencode.ai/docs/agents/) |
| Tools | file | `.opencode/tools/` | `.ts`, `.js` | `~/.config/opencode/tools/` | [Docs](https://opencode.ai/docs/tools/) |
| Rules | file | `.opencode/rules/` | `.md` | `~/.config/opencode/rules/` | [Docs](https://opencode.ai) |
| AGENTS.md | file | `.` (root) | `.md` | `~/.config/opencode/` | [Docs](https://opencode.ai/docs) |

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
