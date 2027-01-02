# Goose

<!-- AUTO-GENERATED:TOOL_PATHS:goose START -->
| 类型 | 子类型 | 模式 | 项目路径 | 用户级路径覆盖 | 文件后缀 | 文档 |
|---|---|---|---|---|---|---|
| 代理 | `agents` | file | `.goose/agents/` | `~/.config/goose/agents` | `.md` | [文档](https://goose-docs.ai) |
| 命令 | `commands` | file | `.goose/recipes/` | `~/.config/goose/recipes` | `.md` | [文档](https://goose-docs.ai) |
| 规则 | `rules` | file | `.`（根目录） | `~/.config/goose` | `.goosehints`, `.md` | [文档](https://goose-docs.ai) |
| 技能 | `skills` | directory | `.goose/skills/` | `~/.config/goose/skills` | — | [文档](https://goose-docs.ai) |
<!-- AUTO-GENERATED:TOOL_PATHS:goose END -->

## Rules

```bash
# 项目根目录下的 .goosehints 或 .md 文件
ais goose rules add .goosehints
ais goose rules rm .goosehints
```

## Skills

```bash
ais goose skills add code-review
ais goose skills rm code-review
```

## Commands（recipes）

```bash
ais goose commands add release-recipe
ais goose commands rm release-recipe
```

## Agents

```bash
ais goose agents add reviewer
ais goose agents rm reviewer
```

## 用户模式

```bash
# Goose 使用 XDG 路径 ~/.config/goose/
ais goose skills add code-review --user      # → ~/.config/goose/skills/code-review
ais goose commands add release-recipe --user # → ~/.config/goose/recipes/release-recipe.md
ais goose agents add reviewer --user         # → ~/.config/goose/agents/reviewer.md
ais goose rules add .goosehints --user       # → ~/.config/goose/.goosehints
```

## 安装全部

```bash
ais goose install
```

## 参考

- [Goose 文档](https://goose-docs.ai)
