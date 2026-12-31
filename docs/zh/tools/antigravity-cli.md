# Antigravity CLI (`agy`)

Google Antigravity CLI。命令组名为 `agy`，也接受工具名 `antigravity-cli`。

| 类型 | 模式 | 默认源目录 | 文件后缀 | 用户级（`--user`） | 文档 |
|------|------|------------|----------|--------------------|------|
| Agents | file | `.agents/agents/` | `.md` | `~/.gemini/config/agents/` | [文档](https://antigravity.google/docs/customization-discovery.md) |
| Rules | file | `.agents/rules/` | `.md` | `~/.gemini/config/rules/` | [文档](https://antigravity.google/docs) |
| Skills | directory | `.agents/skills/` | - | `~/.gemini/config/skills/` | [文档](https://antigravity.google/docs) |
| Workflows | file | `.agents/workflows/` | `.md` | `~/.agents/workflows/` | [文档](https://antigravity.google/docs) |

## Agents

```bash
ais agy agents add reviewer
ais agy agents rm reviewer
```

## Rules

```bash
ais agy rules add project-style
ais agy rules rm project-style
```

## Skills

```bash
ais agy skills add code-review
ais agy skills rm code-review
```

## Workflows

```bash
ais agy workflows add release-check
ais agy workflows rm release-check
```

## 用户模式

```bash
# 全局配置位于 ~/.gemini/config/
ais agy skills add code-review --user    # → ~/.gemini/config/skills/code-review
ais agy rules add project-style --user   # → ~/.gemini/config/rules/project-style.md
ais agy agents add reviewer --user       # → ~/.gemini/config/agents/reviewer.md
ais agy workflows add release-check --user  # → ~/.agents/workflows/release-check.md
```

## 安装全部

```bash
ais agy install
```

::: info
Workflows 没有单独的全局目录：`--user` 时链接到 `~/.agents/workflows/`。
:::

## 参考

- [Antigravity 自定义发现文档](https://antigravity.google/docs/customization-discovery.md)
- [Antigravity 文档](https://antigravity.google/docs)
