# Qwen Code

| 类型 | 模式 | 默认源目录 | 文件后缀 | 用户级（`--user`） | 文档 |
|------|------|------------|----------|--------------------|------|
| Agents | file | `.qwen/agents/` | `.md` | `~/.qwen/agents/` | [文档](https://github.com/QwenLM/qwen-code) |
| AGENTS.md | file | `.`（根目录） | `.md` | `~/.qwen/` | [文档](https://github.com/QwenLM/qwen-code) |
| Commands | file | `.qwen/commands/` | `.md` | `~/.qwen/commands/` | [文档](https://github.com/QwenLM/qwen-code) |
| Rules | file | `.qwen/rules/` | `.md` | `~/.qwen/rules/` | [文档](https://github.com/QwenLM/qwen-code) |
| Skills | directory | `.qwen/skills/` | - | `~/.qwen/skills/` | [文档](https://github.com/QwenLM/qwen-code) |
| Workflows | file | `.qwen/workflows/` | `.md` | `~/.qwen/workflows/` | [文档](https://github.com/QwenLM/qwen-code) |

## Rules

```bash
ais qwen rules add project-style
ais qwen rules rm project-style
```

## Skills

```bash
ais qwen skills add code-review
ais qwen skills rm code-review
```

## Commands

```bash
ais qwen commands add deploy-docs
ais qwen commands rm deploy-docs
```

## Agents

```bash
ais qwen agents add reviewer
ais qwen agents rm reviewer
```

## Workflows

```bash
ais qwen workflows add release
ais qwen workflows rm release
ais qwen workflows add release --user    # → ~/.qwen/workflows/release.md
```

## AGENTS.md

```bash
# 项目级
ais qwen md add AGENTS                   # → ./AGENTS.md

# 用户级
ais qwen md add AGENTS --user            # → ~/.qwen/AGENTS.md
```

## 安装全部

```bash
ais qwen install
```

## 参考

- [Qwen Code](https://github.com/QwenLM/qwen-code)
