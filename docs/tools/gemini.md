# Gemini CLI

<!-- AUTO-GENERATED:TOOL_PATHS:gemini START -->
| Type | Subtype | Mode | Project Path | User Path Override | File Suffixes | Docs |
|---|---|---|---|---|---|---|
| Agents | `agents` | file | `.gemini/agents/` | `~/.gemini/agents` | `.md` | [Docs](https://github.com/google-gemini/gemini-cli) |
| Commands | `commands` | file | `.gemini/commands/` | `~/.gemini/commands` | `.toml` | [Docs](https://github.com/google-gemini/gemini-cli) |
| AGENTS.md | `md` | file | `.gemini/` | — | `.md` | [Docs](https://github.com/google-gemini/gemini-cli) |
| Skills | `skills` | directory | `.gemini/skills/` | `~/.gemini/skills` | — | [Docs](https://github.com/google-gemini/gemini-cli) |
<!-- AUTO-GENERATED:TOOL_PATHS:gemini END -->

## Commands

```bash
ais gemini commands add deploy-docs
ais gemini commands rm deploy-docs
```

## Skills

```bash
ais gemini skills add code-review
ais gemini skills rm code-review
```

## Agents

```bash
ais gemini agents add code-analyzer
ais gemini agents rm code-analyzer
```

## GEMINI.md

```bash
# Project-level
ais gemini md add GEMINI

# User-level
ais gemini md add GEMINI --user    # → ~/.gemini/GEMINI.md
```

## User Mode

```bash
# --user links into ~/.gemini/ with the same layout as the project
ais gemini commands add deploy-docs --user    # → ~/.gemini/commands/deploy-docs.toml
ais gemini skills add code-review --user      # → ~/.gemini/skills/code-review
ais gemini agents add code-analyzer --user    # → ~/.gemini/agents/code-analyzer.md
ais install --global                          # restore user-level entries on a new machine
```

## Install All

```bash
ais gemini install
```

## Reference

- [Gemini CLI Commands Docs](https://geminicli.com/docs/cli/custom-commands/)
- [Gemini CLI Skills Docs](https://geminicli.com/docs/cli/skills/)
- [Gemini CLI Agents Docs](https://geminicli.com/docs/core/subagents/)
- [Gemini CLI Website](https://geminicli.com/)
