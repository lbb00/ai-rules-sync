# Windsurf

| Type | Mode | Default Source Directory | File Suffixes | User-Level (`--user`) | Documentation |
|------|------|--------------------------|---------------|-----------------------|---------------|
| Rules | file | `.windsurf/rules/` | `.md` | `~/.codeium/windsurf/memories/` | [Docs](https://docs.windsurf.com/windsurf/cascade/memories) |
| Skills | directory | `.windsurf/skills/` | - | `~/.codeium/windsurf/skills/` | [Docs](https://docs.windsurf.com/windsurf/cascade/skills) |
| Commands | file | `.windsurf/workflows/` | `.md` | `~/.codeium/windsurf/global_workflows/` | [Docs](https://docs.windsurf.com) |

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
