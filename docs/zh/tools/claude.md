# Claude Code

<!-- AUTO-GENERATED:TOOL_PATHS:claude START -->
| 类型 | 子类型 | 模式 | 项目路径 | 用户级路径覆盖 | 文件后缀 | 文档 |
|---|---|---|---|---|---|---|
| 代理 | `agents` | file | `.claude/agents/` | — | `.md` | [文档](https://code.claude.com/docs) |
| 命令 | `commands` | file | `.claude/commands/` | `~/.claude/commands` | `.md` | [文档](https://code.claude.com/docs) |
| AGENTS.md | `md` | file | `.claude/` | — | `.md` | [文档](https://code.claude.com/docs) |
| 规则 | `rules` | file | `.claude/rules/` | — | `.md` | [文档](https://code.claude.com/docs) |
| 技能 | `skills` | directory | `.claude/skills/` | — | — | [文档](https://code.claude.com/docs) |
| 工作流 | `workflows` | file | `.claude/workflows/` | `~/.claude/workflows` | `.md` | [文档](https://code.claude.com/docs) |
<!-- AUTO-GENERATED:TOOL_PATHS:claude END -->

## Rules

```bash
ais claude rules add general
ais claude rules rm general
```

## Skills

```bash
ais claude skills add code-review
ais claude skills rm code-review
```

## Subagents

```bash
ais claude agents add debugger
ais claude agents rm debugger
```

## Commands

```bash
ais claude commands add deploy-docs
ais claude commands rm deploy-docs

# 用户级
ais claude commands add deploy-docs --user   # → ~/.claude/commands/deploy-docs.md
```

## Workflows

```bash
ais claude workflows add release
ais claude workflows rm release

# 用户级
ais claude workflows add release --user      # → ~/.claude/workflows/release.md
```

## CLAUDE.md

```bash
# 项目级
ais claude md add CLAUDE

# 用户级（个人配置）
ais claude md add CLAUDE --user           # → ~/.claude/CLAUDE.md
ais claude md rm CLAUDE --user
```

## 安装全部

```bash
ais claude install
```

## 参考

- [Claude Code Rules 文档](https://code.claude.com/docs/en/memory)
- [Claude Code Skills 文档](https://code.claude.com/docs/en/skills)
- [Claude Code Subagents 文档](https://code.claude.com/docs/en/sub-agents)
- [CLAUDE.md 文档](https://docs.anthropic.com/en/docs/claude-code/memory)
