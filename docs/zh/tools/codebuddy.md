# CodeBuddy

| 类型 | 模式 | 默认源目录 | 文件后缀 | 文档 |
|------|------|------------|----------|------|
| Agents | file | `.codebuddy/agents/` | `.md` | [文档](https://copilot.tencent.com/) |
| CODEBUDDY.md | file | `.codebuddy/` | `.md` | [文档](https://copilot.tencent.com/) |
| Commands | file | `.codebuddy/commands/` | `.md` | [文档](https://copilot.tencent.com/) |
| Rules | file | `.codebuddy/rules/` | `.md` | [文档](https://copilot.tencent.com/) |
| Skills | directory | `.codebuddy/skills/` | - | [文档](https://copilot.tencent.com/) |
| Workflows | file | `.codebuddy/workflows/` | `.md` | [文档](https://copilot.tencent.com/) |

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
