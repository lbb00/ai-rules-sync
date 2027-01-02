# Trae

<!-- AUTO-GENERATED:TOOL_PATHS:trae START -->
| 类型 | 子类型 | 模式 | 项目路径 | 用户级路径覆盖 | 文件后缀 | 文档 |
|---|---|---|---|---|---|---|
| 代理 | `agents` | file | `.trae/agents/` | — | `.md` | [文档](https://docs.trae.ai) |
| 命令 | `commands` | file | `.trae/commands/` | — | `.md` | [文档](https://docs.trae.ai) |
| AGENTS.md | `md` | file | `.`（根目录） | — | `.md` | [文档](https://docs.trae.ai) |
| 规则 | `rules` | file | `.trae/rules/` | — | `.md` | [文档](https://docs.trae.ai) |
| 技能 | `skills` | directory | `.trae/skills/` | — | — | [文档](https://docs.trae.ai) |
<!-- AUTO-GENERATED:TOOL_PATHS:trae END -->

## Rules

```bash
ais trae rules add project-rules
ais trae rules rm project-rules
```

## Skills

```bash
ais trae skills add adapter-builder
ais trae skills rm adapter-builder
```

## Agents

```bash
ais trae agents add code-reviewer
ais trae agents rm code-reviewer
```

## Commands

```bash
ais trae commands add deploy-docs
ais trae commands rm deploy-docs
```

## AGENTS.md

```bash
# 项目级：链接 ./AGENTS.md
ais trae md add AGENTS
ais trae md rm AGENTS
```

## Trae CN

Trae CN 使用独立的命令组 `trae-cn`。项目级路径与 Trae 相同，全局（`--user`）路径不同。

| 类型 | 模式 | 项目路径 | 用户级（`--user`） | 文档 |
|------|------|----------|--------------------|------|
| Rules | file | `.trae/rules/` | `~/.trae-cn/user_rules/` | [文档](https://docs.trae.cn/ide/rules) |
| Skills | directory | `.trae/skills/` | `~/.trae-cn/skills/` | [文档](https://www.trae.cn) |

```bash
ais trae-cn rules add project-rules
ais trae-cn skills add adapter-builder

# 用户级
ais trae-cn rules add project-rules --user      # → ~/.trae-cn/user_rules/project-rules.md
ais trae-cn skills add adapter-builder --user   # → ~/.trae-cn/skills/adapter-builder
```

## 安装全部

```bash
ais trae install
ais trae-cn install
```

## 参考

- [Trae Rules 文档](https://docs.trae.ai/ide/rules)
- [Trae Skills 文档](https://docs.trae.ai/ide/skills)
- [Trae 文档](https://docs.trae.ai)
- [Trae CN Rules 文档](https://docs.trae.cn/ide/rules)
