# Windsurf

<!-- AUTO-GENERATED:TOOL_PATHS:windsurf START -->
| Type | Subtype | Mode | Project Path | User Path Override | File Suffixes | Docs |
|---|---|---|---|---|---|---|
| Commands | `commands` | file | `.windsurf/workflows/` | `~/.codeium/windsurf/global_workflows` | `.md` | [Docs](https://docs.windsurf.com) |
| Rules | `rules` | file | `.windsurf/rules/` | `~/.codeium/windsurf/memories` | `.md` | [Docs](https://docs.windsurf.com) |
| Skills | `skills` | directory | `.windsurf/skills/` | `~/.codeium/windsurf/skills` | — | [Docs](https://docs.windsurf.com) |
<!-- AUTO-GENERATED:TOOL_PATHS:windsurf END -->

## Rules

```bash
ais windsurf rules add project-style
ais windsurf rules rm project-style
```

## Skills

```bash
ais windsurf skills add deploy-staging
ais windsurf skills rm deploy-staging
```

## Commands

```bash
ais windsurf commands add deploy-docs
ais windsurf commands rm deploy-docs
```

## User Mode

```bash
# Global Windsurf config lives under ~/.codeium/windsurf/
ais windsurf rules add project-style --user     # → ~/.codeium/windsurf/memories/project-style.md
ais windsurf skills add deploy-staging --user   # → ~/.codeium/windsurf/skills/deploy-staging
ais windsurf commands add deploy-docs --user    # → ~/.codeium/windsurf/global_workflows/deploy-docs.md
```

## Install All

```bash
ais windsurf install
```

::: tip
Windsurf Memories are managed inside Cascade UI/runtime. AIS syncs file-based artifacts (`.windsurf/rules`, `.windsurf/skills`, and `.windsurf/workflows`; globally `~/.codeium/windsurf/`).
:::

## Reference

- [Windsurf Rules Docs](https://docs.windsurf.com/windsurf/cascade/memories)
- [Windsurf Skills Docs](https://docs.windsurf.com/windsurf/cascade/skills)
- [Windsurf Docs](https://docs.windsurf.com)
