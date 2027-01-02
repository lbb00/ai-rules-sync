# Windsurf

<!-- AUTO-GENERATED:TOOL_PATHS:windsurf START -->
| 类型 | 子类型 | 模式 | 项目路径 | 用户级路径覆盖 | 文件后缀 | 文档 |
|---|---|---|---|---|---|---|
| 命令 | `commands` | file | `.windsurf/workflows/` | `~/.codeium/windsurf/global_workflows` | `.md` | [文档](https://docs.windsurf.com) |
| 规则 | `rules` | file | `.windsurf/rules/` | `~/.codeium/windsurf/memories` | `.md` | [文档](https://docs.windsurf.com) |
| 技能 | `skills` | directory | `.windsurf/skills/` | `~/.codeium/windsurf/skills` | — | [文档](https://docs.windsurf.com) |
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

## 用户模式

```bash
# Windsurf 全局配置位于 ~/.codeium/windsurf/
ais windsurf rules add project-style --user     # → ~/.codeium/windsurf/memories/project-style.md
ais windsurf skills add deploy-staging --user   # → ~/.codeium/windsurf/skills/deploy-staging
ais windsurf commands add deploy-docs --user    # → ~/.codeium/windsurf/global_workflows/deploy-docs.md
```

## 安装全部

```bash
ais windsurf install
```

::: tip
Windsurf Memories 在 Cascade UI/运行时中管理。AIS 同步基于文件的资产（`.windsurf/rules`、`.windsurf/skills` 和 `.windsurf/workflows`；全局为 `~/.codeium/windsurf/`）。
:::

## 参考

- [Windsurf Rules 文档](https://docs.windsurf.com/windsurf/cascade/memories)
- [Windsurf Skills 文档](https://docs.windsurf.com/windsurf/cascade/skills)
- [Windsurf 文档](https://docs.windsurf.com)
