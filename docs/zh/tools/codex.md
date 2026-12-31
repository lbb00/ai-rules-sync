# Codex

<!-- AUTO-GENERATED:TOOL_PATHS:codex START -->
| 类型 | 子类型 | 模式 | 项目路径 | 用户级路径覆盖 | 文件后缀 | 文档 |
|---|---|---|---|---|---|---|
| 代理 | `agents` | file | `.codex/agents/` | — | `.toml` | [文档](https://developers.openai.com/codex) |
| AGENTS.md | `md` | file | `.codex/` | — | `.md` | [文档](https://developers.openai.com/codex) |
| 提示词 | `prompts` | file | `.codex/prompts/` | `~/.codex/prompts` | `.md` | [文档](https://developers.openai.com/codex) |
| 规则 | `rules` | file | `.codex/rules/` | — | `.rules` | [文档](https://developers.openai.com/codex) |
| 技能 | `skills` | directory | `.agents/skills/` | — | — | [文档](https://developers.openai.com/codex) |
<!-- AUTO-GENERATED:TOOL_PATHS:codex END -->

## Rules

```bash
# Starlark 语法，用于沙箱控制
ais codex rules add default
ais codex rules rm default
```

## Skills

```bash
ais codex skills add code-assistant
ais codex skills rm code-assistant
```

::: info
Codex skills 使用 `.agents/skills/`（非 `.codex/skills/`），遵循 OpenAI 文档。
:::

## Agents

```bash
ais codex agents add code-reviewer
ais codex agents rm code-reviewer
```

## Prompts

```bash
ais codex prompts add review-pr
ais codex prompts rm review-pr

# 用户级
ais codex prompts add review-pr --user   # → ~/.codex/prompts/review-pr.md
```

## AGENTS.md

```bash
# 项目级
ais codex md add AGENTS

# 用户级
ais codex md add AGENTS --user    # → ~/.codex/AGENTS.md
```

## 导入

```bash
ais codex rules import my-sandbox-rules
ais codex skills import my-helper-skill
```

## 安装全部

```bash
ais codex install
```

## 参考

- [Codex Rules 文档](https://developers.openai.com/codex/rules)
- [Codex Skills 文档](https://developers.openai.com/codex/skills)
- [Codex 文档](https://developers.openai.com/codex)
