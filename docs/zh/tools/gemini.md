# Gemini CLI

<!-- AUTO-GENERATED:TOOL_PATHS:gemini START -->
| 类型 | 子类型 | 模式 | 项目路径 | 用户级路径覆盖 | 文件后缀 | 文档 |
|---|---|---|---|---|---|---|
| 代理 | `agents` | file | `.gemini/agents/` | `~/.gemini/agents` | `.md` | [文档](https://github.com/google-gemini/gemini-cli) |
| 命令 | `commands` | file | `.gemini/commands/` | `~/.gemini/commands` | `.toml` | [文档](https://github.com/google-gemini/gemini-cli) |
| AGENTS.md | `md` | file | `.gemini/` | — | `.md` | [文档](https://github.com/google-gemini/gemini-cli) |
| 技能 | `skills` | directory | `.gemini/skills/` | `~/.gemini/skills` | — | [文档](https://github.com/google-gemini/gemini-cli) |
<!-- AUTO-GENERATED:TOOL_PATHS:gemini END -->

## Commands

```bash
ais gemini commands add deploy-docs
ais gemini commands rm deploy-docs
```

## Skills

```bash
ais gemini skills add code-review
ais gemini skills rm code-review
```

## Agents

```bash
ais gemini agents add code-analyzer
ais gemini agents rm code-analyzer
```

## GEMINI.md

```bash
# 项目级
ais gemini md add GEMINI

# 用户级
ais gemini md add GEMINI --user    # → ~/.gemini/GEMINI.md
```

## 用户模式

```bash
# --user 链接到 ~/.gemini/，目录结构与项目级一致
ais gemini commands add deploy-docs --user    # → ~/.gemini/commands/deploy-docs.toml
ais gemini skills add code-review --user      # → ~/.gemini/skills/code-review
ais gemini agents add code-analyzer --user    # → ~/.gemini/agents/code-analyzer.md
ais install --global                          # 在新机器上恢复用户级条目
```

## 安装全部

```bash
ais gemini install
```

## 参考

- [Gemini CLI Commands 文档](https://geminicli.com/docs/cli/custom-commands/)
- [Gemini CLI Skills 文档](https://geminicli.com/docs/cli/skills/)
- [Gemini CLI Agents 文档](https://geminicli.com/docs/core/subagents/)
- [Gemini CLI 网站](https://geminicli.com/)
