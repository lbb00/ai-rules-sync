# Kimi Code CLI

<!-- AUTO-GENERATED:TOOL_PATHS:kimi START -->
| 类型 | 子类型 | 模式 | 项目路径 | 用户级路径覆盖 | 文件后缀 | 文档 |
|---|---|---|---|---|---|---|
| 代理 | `agents` | file | `.kimi/agents/` | `~/.kimi/agents` | `.md` | [文档](https://github.com/MoonshotAI/kimi-cli) |
| AGENTS.md | `md` | file | `.`（根目录） | `~/.kimi` | `.md` | [文档](https://github.com/MoonshotAI/kimi-cli) |
| 技能 | `skills` | directory | `.kimi/skills/` | `~/.kimi/skills` | — | [文档](https://github.com/MoonshotAI/kimi-cli) |
<!-- AUTO-GENERATED:TOOL_PATHS:kimi END -->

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
