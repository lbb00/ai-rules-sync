# Roo Code

<!-- AUTO-GENERATED:TOOL_PATHS:roo START -->
| 类型 | 子类型 | 模式 | 项目路径 | 用户级路径覆盖 | 文件后缀 | 文档 |
|---|---|---|---|---|---|---|
| 命令 | `commands` | file | `.roo/commands/` | `~/.roo/commands` | `.md` | [文档](https://docs.roocode.com) |
| AGENTS.md | `md` | file | `.`（根目录） | — | `.md` | [文档](https://docs.roocode.com) |
| 规则 | `rules` | file | `.roo/rules/` | `~/.roo/rules` | `.md` | [文档](https://docs.roocode.com) |
| 技能 | `skills` | directory | `.roo/skills/` | `~/.roo/skills` | — | [文档](https://docs.roocode.com) |
<!-- AUTO-GENERATED:TOOL_PATHS:roo END -->

## Rules

```bash
ais roo rules add project-style
ais roo rules rm project-style
```

## Skills

```bash
ais roo skills add code-review
ais roo skills rm code-review
```

## Commands

```bash
ais roo commands add deploy-docs
ais roo commands rm deploy-docs
```

## AGENTS.md

```bash
ais roo md add AGENTS                    # → ./AGENTS.md
```

## 用户模式

```bash
ais roo skills add code-review --user    # → ~/.roo/skills/code-review
```

## 安装全部

```bash
ais roo install
```

## 参考

- [Roo Code 文档](https://docs.roocode.com)
