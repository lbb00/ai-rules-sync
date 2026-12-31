# Mistral Vibe

| 类型 | 模式 | 默认源目录 | 文件后缀 | 用户级（`--user`） | 文档 |
|------|------|------------|----------|--------------------|------|
| Agents | file | `.vibe/agents/` | `.md` | `~/.vibe/agents/` | [文档](https://github.com/mistralai/mistral-vibe) |
| Prompts | file | `.vibe/prompts/` | `.md` | `~/.vibe/prompts/` | [文档](https://github.com/mistralai/mistral-vibe) |
| Skills | directory | `.vibe/skills/` | - | `~/.vibe/skills/` | [文档](https://github.com/mistralai/mistral-vibe) |

## Skills

```bash
ais mistral-vibe skills add code-review
ais mistral-vibe skills rm code-review
```

## Agents

```bash
ais mistral-vibe agents add reviewer
ais mistral-vibe agents rm reviewer
```

## Prompts

```bash
ais mistral-vibe prompts add review-pr
ais mistral-vibe prompts rm review-pr
```

## 用户模式

```bash
ais mistral-vibe skills add code-review --user   # → ~/.vibe/skills/code-review
```

## 安装全部

```bash
ais mistral-vibe install
```

## 参考

- [Mistral Vibe](https://github.com/mistralai/mistral-vibe)
