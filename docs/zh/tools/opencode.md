# OpenCode

<!-- AUTO-GENERATED:TOOL_PATHS:opencode START -->
| 类型 | 子类型 | 模式 | 项目路径 | 用户级路径覆盖 | 文件后缀 | 文档 |
|---|---|---|---|---|---|---|
| 代理 | `agents` | file | `.opencode/agents/` | `~/.config/opencode/agents` | `.md` | [文档](https://opencode.ai/docs) |
| 命令 | `commands` | file | `.opencode/commands/` | `~/.config/opencode/commands` | `.md` | [文档](https://opencode.ai/docs) |
| AGENTS.md | `md` | file | `.`（根目录） | `~/.config/opencode` | `.md` | [文档](https://opencode.ai/docs) |
| 规则 | `rules` | file | `.opencode/rules/` | `~/.config/opencode/rules` | `.md` | [文档](https://opencode.ai/docs) |
| 技能 | `skills` | directory | `.opencode/skills/` | `~/.config/opencode/skills` | — | [文档](https://opencode.ai/docs) |
| 工具 | `tools` | file | `.opencode/tools/` | `~/.config/opencode/tools` | `.ts`, `.js` | [文档](https://opencode.ai/docs) |
<!-- AUTO-GENERATED:TOOL_PATHS:opencode END -->

## Commands

```bash
ais opencode commands add build-optimizer
ais opencode commands rm build-optimizer
```

## Skills

```bash
ais opencode skills add refactor-helper
ais opencode skills rm refactor-helper
```

## Agents

```bash
ais opencode agents add code-reviewer
ais opencode agents rm code-reviewer
```

## Tools

```bash
ais opencode tools add project-analyzer
ais opencode tools rm project-analyzer
```

## AGENTS.md

```bash
# 项目级：链接 ./AGENTS.md
ais opencode md add AGENTS

# 用户级
ais opencode md add AGENTS --user    # → ~/.config/opencode/AGENTS.md
```

## 用户模式

```bash
# OpenCode 使用 XDG 路径：~/.config/opencode/
ais opencode commands add my-cmd --user    # → ~/.config/opencode/commands/my-cmd.md
ais opencode skills add my-skill --user    # → ~/.config/opencode/skills/my-skill
```

## 安装全部

```bash
ais opencode install
```

## 参考

- [OpenCode Commands 文档](https://opencode.ai/docs/commands/)
- [OpenCode Skills 文档](https://opencode.ai/docs/skills/)
- [OpenCode Agents 文档](https://opencode.ai/docs/agents/)
- [OpenCode Tools 文档](https://opencode.ai/docs/tools/)
