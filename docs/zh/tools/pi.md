# Pi Coding Agent

<!-- AUTO-GENERATED:TOOL_PATHS:pi START -->
| 类型 | 子类型 | 模式 | 项目路径 | 用户级路径覆盖 | 文件后缀 | 文档 |
|---|---|---|---|---|---|---|
| AGENTS.md | `md` | file | `.`（根目录） | `~/.pi/agent` | `.md` | [文档](https://github.com/earendil-works/pi) |
| 提示词 | `prompts` | file | `.pi/prompts/` | `~/.pi/agent/prompts` | `.md` | [文档](https://github.com/earendil-works/pi) |
| 技能 | `skills` | directory | `.pi/skills/` | `~/.pi/agent/skills` | — | [文档](https://github.com/earendil-works/pi) |
<!-- AUTO-GENERATED:TOOL_PATHS:pi END -->

## Skills

```bash
ais pi skills add code-review
ais pi skills rm code-review
```

## Prompts

```bash
ais pi prompts add review-pr
ais pi prompts rm review-pr
```

## AGENTS.md

```bash
# 项目级
ais pi md add AGENTS                     # → ./AGENTS.md

# 用户级
ais pi md add AGENTS --user              # → ~/.pi/agent/AGENTS.md
```

## 用户模式

```bash
# Pi 的全局资产位于 ~/.pi/agent/
ais pi skills add code-review --user     # → ~/.pi/agent/skills/code-review
ais pi prompts add review-pr --user      # → ~/.pi/agent/prompts/review-pr.md
```

## 安装全部

```bash
ais pi install
```

## 参考

- [Pi Coding Agent](https://github.com/earendil-works/pi)
