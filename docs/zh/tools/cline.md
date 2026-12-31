# Cline

<!-- AUTO-GENERATED:TOOL_PATHS:cline START -->
| 类型 | 子类型 | 模式 | 项目路径 | 用户级路径覆盖 | 文件后缀 | 文档 |
|---|---|---|---|---|---|---|
| 代理 | `agents` | file | `.cline/agents/` | — | `.yaml`, `.yml` | [文档](https://docs.cline.bot) |
| 命令 | `commands` | file | `.clinerules/workflows/` | — | `.md` | [文档](https://docs.cline.bot) |
| 规则 | `rules` | file | `.clinerules/` | — | `.md`, `.txt` | [文档](https://docs.cline.bot) |
| 技能 | `skills` | directory | `.cline/skills/` | — | — | [文档](https://docs.cline.bot) |
<!-- AUTO-GENERATED:TOOL_PATHS:cline END -->

## Rules

```bash
ais cline rules add coding
ais cline rules rm coding
```

## Skills

```bash
ais cline skills add release-checklist
ais cline skills rm release-checklist
```

## Commands

```bash
ais cline commands add deploy-docs
ais cline commands rm deploy-docs
```

## Agents

```bash
ais cline agents add code-reviewer
ais cline agents rm code-reviewer
```

## 安装全部

```bash
ais cline install
```

## 参考

- [Cline Rules 文档](https://docs.cline.bot/customization/cline-rules)
- [Cline Skills 文档](https://docs.cline.bot/customization/skills)
- [Cline 文档](https://docs.cline.bot)
