# Roo Code

| Type | Mode | Default Source Directory | File Suffixes | User-Level (`--user`) | Documentation |
|------|------|--------------------------|---------------|-----------------------|---------------|
| AGENTS.md | file | `.` (root) | `.md` | `~/AGENTS.md` | [Docs](https://docs.roocode.com) |
| Commands | file | `.roo/commands/` | `.md` | `~/.roo/commands/` | [Docs](https://docs.roocode.com) |
| Rules | file | `.roo/rules/` | `.md` | `~/.roo/rules/` | [Docs](https://docs.roocode.com) |
| Skills | directory | `.roo/skills/` | - | `~/.roo/skills/` | [Docs](https://docs.roocode.com) |

## Rules

```bash
ais roo rules add project-style
ais roo rules rm project-style
```

## Skills

```bash
ais roo skills add code-review
ais roo skills rm code-review
```

## Commands

```bash
ais roo commands add deploy-docs
ais roo commands rm deploy-docs
```

## AGENTS.md

```bash
ais roo md add AGENTS                    # → ./AGENTS.md
```

## User Mode

```bash
ais roo skills add code-review --user    # → ~/.roo/skills/code-review
```

## Install All

```bash
ais roo install
```

## Reference

- [Roo Code Docs](https://docs.roocode.com)
