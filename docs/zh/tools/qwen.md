# Qwen Code

<!-- AUTO-GENERATED:TOOL_PATHS:qwen START -->
| 类型 | 子类型 | 模式 | 项目路径 | 用户级路径覆盖 | 文件后缀 | 文档 |
|---|---|---|---|---|---|---|
| 代理 | `agents` | file | `.qwen/agents/` | — | `.md` | [文档](https://github.com/QwenLM/qwen-code) |
| 命令 | `commands` | file | `.qwen/commands/` | — | `.md` | [文档](https://github.com/QwenLM/qwen-code) |
| AGENTS.md | `md` | file | `.`（根目录） | `~/.qwen` | `.md` | [文档](https://github.com/QwenLM/qwen-code) |
| 规则 | `rules` | file | `.qwen/rules/` | — | `.md` | [文档](https://github.com/QwenLM/qwen-code) |
| 技能 | `skills` | directory | `.qwen/skills/` | — | — | [文档](https://github.com/QwenLM/qwen-code) |
| 工作流 | `workflows` | file | `.qwen/workflows/` | `~/.qwen/workflows` | `.md` | [文档](https://github.com/QwenLM/qwen-code) |
<!-- AUTO-GENERATED:TOOL_PATHS:qwen END -->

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
