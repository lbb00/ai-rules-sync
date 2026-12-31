# Roo Code

| 类型 | 模式 | 默认源目录 | 文件后缀 | 用户级（`--user`） | 文档 |
|------|------|------------|----------|--------------------|------|
| AGENTS.md | file | `.` （根目录） | `.md` | `~/AGENTS.md` | [文档](https://docs.roocode.com) |
| Commands | file | `.roo/commands/` | `.md` | `~/.roo/commands/` | [文档](https://docs.roocode.com) |
| Rules | file | `.roo/rules/` | `.md` | `~/.roo/rules/` | [文档](https://docs.roocode.com) |
| Skills | directory | `.roo/skills/` | - | `~/.roo/skills/` | [文档](https://docs.roocode.com) |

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
