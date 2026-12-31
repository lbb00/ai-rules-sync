# Kiro

| 类型 | 模式 | 默认源目录 | 文件后缀 | 用户级（`--user`） | 文档 |
|------|------|------------|----------|--------------------|------|
| Agents | file | `.kiro/agents/` | `.md` | `~/.kiro/agents/` | [文档](https://kiro.dev/docs) |
| Prompts | file | `.kiro/prompts/` | `.md` | `~/.kiro/prompts/` | [文档](https://kiro.dev/docs) |
| Rules（steering） | file | `.kiro/steering/` | `.md` | `~/.kiro/steering/` | [文档](https://kiro.dev/docs) |
| Skills | directory | `.kiro/skills/` | - | `~/.kiro/skills/` | [文档](https://kiro.dev/docs) |

## Rules（steering）

```bash
ais kiro rules add project-style         # → .kiro/steering/project-style.md
ais kiro rules rm project-style
```

## Skills

```bash
ais kiro skills add code-review
ais kiro skills rm code-review
```

## Agents

```bash
ais kiro agents add reviewer
ais kiro agents rm reviewer
```

## Prompts

```bash
ais kiro prompts add review-pr
ais kiro prompts rm review-pr
```

## 用户模式

```bash
ais kiro skills add code-review --user   # → ~/.kiro/skills/code-review
ais kiro rules add project-style --user  # → ~/.kiro/steering/project-style.md
```

## 安装全部

```bash
ais kiro install
```

## 参考

- [Kiro 文档](https://kiro.dev/docs)
