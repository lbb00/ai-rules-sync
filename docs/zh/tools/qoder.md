# Qoder

同时覆盖 Qoder（`qoder`）和 Qoder CN（`qoder-cn`）。两者项目级目录相同，都在 `.qoder/` 下；区别只在全局（`--user`）位置。

<!-- AUTO-GENERATED:TOOL_PATHS:qoder START -->
| 类型 | 子类型 | 模式 | 项目路径 | 用户级路径覆盖 | 文件后缀 | 文档 |
|---|---|---|---|---|---|---|
| 代理 | `agents` | file | `.qoder/agents/` | `~/.qoder/agents` | `.md` | [文档](https://docs.qoder.com) |
| 命令 | `commands` | file | `.qoder/commands/` | `~/.qoder/commands` | `.md` | [文档](https://docs.qoder.com) |
| AGENTS.md | `md` | file | `.`（根目录） | `~/.qoder` | `.md` | [文档](https://docs.qoder.com) |
| 规则 | `rules` | file | `.qoder/rules/` | `~/.qoder/rules` | `.md` | [文档](https://docs.qoder.com) |
| 技能 | `skills` | directory | `.qoder/skills/` | `~/.qoder/skills` | — | [文档](https://docs.qoder.com) |
<!-- AUTO-GENERATED:TOOL_PATHS:qoder END -->

## Rules

```bash
ais qoder rules add project-style
ais qoder rules rm project-style
```

## Skills

```bash
ais qoder skills add code-review
ais qoder skills rm code-review
```

## Commands

```bash
ais qoder commands add deploy-docs
ais qoder commands rm deploy-docs
```

## Agents

```bash
ais qoder agents add reviewer
ais qoder agents rm reviewer
```

## AGENTS.md

```bash
# 项目级
ais qoder md add AGENTS                  # → ./AGENTS.md

# 用户级
ais qoder md add AGENTS --user           # → ~/.qoder/AGENTS.md
```

## Qoder CN

```bash
# 项目路径相同，全局配置位于 ~/.qoder-cn/
ais qoder-cn skills add code-review
ais qoder-cn rules add project-style
ais qoder-cn commands add deploy-docs
ais qoder-cn agents add reviewer
ais qoder-cn skills add code-review --user   # → ~/.qoder-cn/skills/code-review
ais qoder-cn md add AGENTS --user            # → ~/.qoder-cn/AGENTS.md
```

## 安装全部

```bash
ais qoder install
```

## 参考

- [Qoder 文档](https://docs.qoder.com)
