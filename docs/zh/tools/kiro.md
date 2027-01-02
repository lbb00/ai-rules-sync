# Kiro

<!-- AUTO-GENERATED:TOOL_PATHS:kiro START -->
| 类型 | 子类型 | 模式 | 项目路径 | 用户级路径覆盖 | 文件后缀 | 文档 |
|---|---|---|---|---|---|---|
| 代理 | `agents` | file | `.kiro/agents/` | `~/.kiro/agents` | `.md` | [文档](https://kiro.dev/docs) |
| 提示词 | `prompts` | file | `.kiro/prompts/` | `~/.kiro/prompts` | `.md` | [文档](https://kiro.dev/docs) |
| 规则 | `rules` | file | `.kiro/steering/` | `~/.kiro/steering` | `.md` | [文档](https://kiro.dev/docs) |
| 技能 | `skills` | directory | `.kiro/skills/` | `~/.kiro/skills` | — | [文档](https://kiro.dev/docs) |
<!-- AUTO-GENERATED:TOOL_PATHS:kiro END -->

## Rules（steering）

```bash
ais kiro rules add project-style         # → .kiro/steering/project-style.md
ais kiro rules rm project-style
```

## Skills

```bash
ais kiro skills add code-review
ais kiro skills rm code-review
```

## Agents

```bash
ais kiro agents add reviewer
ais kiro agents rm reviewer
```

## Prompts

```bash
ais kiro prompts add review-pr
ais kiro prompts rm review-pr
```

## 用户模式

```bash
ais kiro skills add code-review --user   # → ~/.kiro/skills/code-review
ais kiro rules add project-style --user  # → ~/.kiro/steering/project-style.md
```

## 安装全部

```bash
ais kiro install
```

## 参考

- [Kiro 文档](https://kiro.dev/docs)
