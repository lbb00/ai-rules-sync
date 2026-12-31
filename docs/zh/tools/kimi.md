# Kimi Code CLI

| 类型 | 模式 | 默认源目录 | 文件后缀 | 用户级（`--user`） | 文档 |
|------|------|------------|----------|--------------------|------|
| Agents | file | `.kimi/agents/` | `.md` | `~/.kimi/agents/` | [文档](https://github.com/MoonshotAI/kimi-cli) |
| AGENTS.md | file | `.` （根目录） | `.md` | `~/.kimi/` | [文档](https://github.com/MoonshotAI/kimi-cli) |
| Skills | directory | `.kimi/skills/` | - | `~/.kimi/skills/` | [文档](https://github.com/MoonshotAI/kimi-cli) |

## Skills

```bash
ais kimi skills add code-review
ais kimi skills rm code-review
ais kimi skills add code-review --user   # → ~/.kimi/skills/code-review
```

## Agents

```bash
ais kimi agents add reviewer
ais kimi agents rm reviewer
```

## AGENTS.md

```bash
# 项目级
ais kimi md add AGENTS                   # → ./AGENTS.md

# 用户级
ais kimi md add AGENTS --user            # → ~/.kimi/AGENTS.md
```

## 安装全部

```bash
ais kimi install
```

::: info
Kimi Code CLI 读取的是 `.kimi/`（不是 `.kimi-code/`）。
:::

## 参考

- [Kimi CLI](https://github.com/MoonshotAI/kimi-cli)
