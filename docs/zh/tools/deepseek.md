# DeepSeek Harness (`dsh`)

DeepSeek Harness。命令组名为 `dsh`，也接受工具名 `deepseek`。

| 类型 | 模式 | 默认源目录 | 文件后缀 | 用户级（`--user`） | 文档 |
|------|------|------------|----------|--------------------|------|
| AGENTS.md | file | `.dsh/` | `.md` | `~/.dsh/` | [文档](https://github.com/deepseek-ai/deepseek-harness) |
| Skills | hybrid | `.dsh/skills/` | `.md` | `~/.dsh/skills/` | [文档](https://github.com/deepseek-ai/deepseek-harness) |

## Skills

```bash
# 目录包（<name>/SKILL.md）和扁平的 <name>.md 文件都支持
ais dsh skills add code-review
ais dsh skills rm code-review

# 用户级
ais dsh skills add code-review --user    # → ~/.dsh/skills/code-review
```

## AGENTS.md

```bash
# 项目级：链接 ./AGENTS.md（源文件位于规则仓库的 .dsh/）
ais dsh md add AGENTS

# 用户级
ais dsh md add AGENTS --user             # → ~/.dsh/AGENTS.md
```

## 安装全部

```bash
ais dsh install
```

::: info
Skills 使用 hybrid 模式：`<name>/SKILL.md` 目录包和扁平的 `<name>.md` 文件都会链接到 `.dsh/skills/`。
:::

## 参考

- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)
