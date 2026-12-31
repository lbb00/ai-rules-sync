# Cursor

<!-- AUTO-GENERATED:TOOL_PATHS:cursor START -->
| 类型 | 子类型 | 模式 | 项目路径 | 用户级路径覆盖 | 文件后缀 | 文档 |
|---|---|---|---|---|---|---|
| 代理 | `agents` | file | `.cursor/agents/` | — | `.md` | [文档](https://cursor.com/docs) |
| 命令 | `commands` | file | `.cursor/commands/` | — | `.md` | [文档](https://cursor.com/docs) |
| 规则 | `rules` | hybrid | `.cursor/rules/` | — | `.mdc`, `.md` | [文档](https://cursor.com/docs) |
| 技能 | `skills` | directory | `.cursor/skills/` | — | — | [文档](https://cursor.com/docs) |
<!-- AUTO-GENERATED:TOOL_PATHS:cursor END -->

## Rules（混合模式）

Cursor 规则同时支持文件和目录链接。

```bash
# 添加 .mdc 文件
ais cursor rules add react
ais cursor rules add coding-standards.mdc

# 添加 .md 文件
ais cursor rules add readme.md

# 添加规则目录
ais cursor rules add my-rule-dir

# 移除
ais cursor rules rm react
```

## Commands

```bash
ais cursor commands add deploy-docs
ais cursor commands rm deploy-docs
```

## Skills

```bash
# 添加技能（目录）
ais cursor skills add code-review
ais cursor skills rm code-review
```

## Subagents

```bash
# 添加 subagent（目录）
ais cursor agents add code-analyzer
ais cursor agents rm code-analyzer
```

## 导入

```bash
ais cursor rules import my-custom-rule
ais cursor rules import my-rule -m "Add custom rule"
ais cursor rules import my-rule --push
ais cursor rules import my-rule --force
```

## 安装全部

```bash
ais cursor install
ais cursor add-all
ais cursor rules add-all
```

## 参考

- [Cursor Rules 文档](https://cursor.com/docs/context/rules)
- [Cursor Commands 文档](https://cursor.com/docs/context/commands)
- [Cursor Skills 文档](https://cursor.com/docs/context/skills)
- [Cursor Subagents 文档](https://cursor.com/docs/context/subagents)
