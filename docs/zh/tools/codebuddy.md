# CodeBuddy

<!-- AUTO-GENERATED:TOOL_PATHS:codebuddy START -->
| 类型 | 子类型 | 模式 | 项目路径 | 用户级路径覆盖 | 文件后缀 | 文档 |
|---|---|---|---|---|---|---|
| 代理 | `agents` | file | `.codebuddy/agents/` | — | `.md` | [文档](https://copilot.tencent.com/) |
| 命令 | `commands` | file | `.codebuddy/commands/` | — | `.md` | [文档](https://copilot.tencent.com/) |
| AGENTS.md | `md` | file | `.codebuddy/` | `~/.codebuddy` | `.md` | [文档](https://copilot.tencent.com/) |
| 规则 | `rules` | file | `.codebuddy/rules/` | — | `.md` | [文档](https://copilot.tencent.com/) |
| 技能 | `skills` | directory | `.codebuddy/skills/` | — | — | [文档](https://copilot.tencent.com/) |
| 工作流 | `workflows` | file | `.codebuddy/workflows/` | — | `.md` | [文档](https://copilot.tencent.com/) |
<!-- AUTO-GENERATED:TOOL_PATHS:codebuddy END -->

## Rules

```bash
ais codebuddy rules add project-style
ais codebuddy rules rm project-style
```

## Skills

```bash
ais codebuddy skills add code-review
ais codebuddy skills rm code-review
```

## Commands

```bash
ais codebuddy commands add deploy-docs
ais codebuddy commands rm deploy-docs
```

## Agents

```bash
ais codebuddy agents add code-reviewer
ais codebuddy agents rm code-reviewer
```

## Workflows

```bash
ais codebuddy workflows add release
ais codebuddy workflows rm release
```

## CODEBUDDY.md

```bash
# 项目级
ais codebuddy md add CODEBUDDY

# 用户级（个人配置）
ais codebuddy md add CODEBUDDY --user    # → ~/.codebuddy/CODEBUDDY.md
```

## 安装全部

```bash
ais codebuddy install
```

## 参考

- [CodeBuddy](https://copilot.tencent.com/)
