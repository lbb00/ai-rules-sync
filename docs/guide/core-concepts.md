# Core Concepts

Understanding five simple primitives unlocks everything in AIS 1.0.

## 1. Single Source of Truth (Global Cache → Projects)

Rules repositories are Git repositories cloned once into your global cache:

- Default config home: `~/.config/ai-rules-sync/`
- Override via environment variable: `AIS_CONFIG_HOME` (highest priority) or `XDG_CONFIG_HOME`
- Cached repositories live under `<config-home>/repos/<repo-name>/`

Every project links directly into the cache rather than copying files. Run `ais update` once and every linked workspace sees the latest changes immediately.

## 2. Explicit Command Surface & Asset Subtypes

AIS 1.0 never guesses which tool or asset type you meant. Every adapter is addressed explicitly:

- **Single tool**: `ais <tool> <subtype> <add|remove|import|install|add-all> [name]`
- **Broadcast group**: `ais <subtype> <add|remove|list> [name] --tools <list>|--profile <name>|--all`

Common subtypes across the 84 tools include `rules`, `skills`, `commands`, `agents`, `instructions`, `prompts`, `tools`, and instruction files (`claude-md`, `gemini-md`, `agents-md`).

## 3. Three Config Layers

| File | Scope | Committed to Git | Purpose |
|---|---|---|---|
| `ai-rules-sync.json` | Project shared | Yes | Team-wide rules, skills, optional `plugins`, and `requiresAis` |
| `ai-rules-sync.local.json` | Project private | No (auto-gitignored) | Personal overrides and private rules in a shared repo |
| `user.json` (`<config-home>/user.json`) | User / Global (`--global` / `--user`) | Optional (dotfiles) | Personal `$HOME` assets and trusted user plugins |

## 4. Named Profiles

Profiles save reusable tool sets for broadcast commands so you don't repeat `--tools`:

```bash
ais config profile set personal --tools claude,codex,cursor
ais config profile list
ais skills add code-review --profile personal
```

## 5. Cross-Platform Link Modes & Out-of-Tree State

By default (`--link-mode auto`), AIS creates symbolic links on macOS/Linux and falls back gracefully on Windows (`symlink → junction → copy`). Pure symlink workspaces write zero extra state files. Managed `copy` and `hardlink` entries store metadata outside the project tree in `~/.ais/state/<project-hash>.json` so your Git working tree stays clean.

## Next Steps

- [Project-Level Sync](/guide/project-level) & [User-Level Sync](/guide/user-level)
- [Multiple Repositories](/guide/multiple-repos) & [Monorepo & Custom Dirs](/guide/monorepo)
- [Configuration Reference](/reference/configuration)
