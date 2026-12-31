# Goose

| 类型 | 模式 | 默认源目录 | 文件后缀 | 用户级（`--user`） | 文档 |
|------|------|------------|----------|--------------------|------|
| Agents | file | `.goose/agents/` | `.md` | `~/.config/goose/agents/` | [文档](https://goose-docs.ai) |
| Commands（recipes） | file | `.goose/recipes/` | `.md` | `~/.config/goose/recipes/` | [文档](https://goose-docs.ai) |
| Rules | file | `.` （根目录） | `.goosehints`, `.md` | `~/.config/goose/` | [文档](https://goose-docs.ai) |
| Skills | directory | `.goose/skills/` | - | `~/.config/goose/skills/` | [文档](https://goose-docs.ai) |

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
