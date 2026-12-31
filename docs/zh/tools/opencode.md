# OpenCode

| 类型 | 模式 | 默认源目录 | 文件后缀 | 用户级（`--user`） | 文档 |
|------|------|------------|----------|--------------------|------|
| Commands | file | `.opencode/commands/` | `.md` | `~/.config/opencode/commands/` | [文档](https://opencode.ai/docs/commands/) |
| Skills | directory | `.opencode/skills/` | - | `~/.config/opencode/skills/` | [文档](https://opencode.ai/docs/skills/) |
| Agents | file | `.opencode/agents/` | `.md` | `~/.config/opencode/agents/` | [文档](https://opencode.ai/docs/agents/) |
| Tools | file | `.opencode/tools/` | `.ts`, `.js` | `~/.config/opencode/tools/` | [文档](https://opencode.ai/docs/tools/) |
| Rules | file | `.opencode/rules/` | `.md` | `~/.config/opencode/rules/` | [文档](https://opencode.ai) |
| AGENTS.md | file | `.`（根目录） | `.md` | `~/.config/opencode/` | [文档](https://opencode.ai/docs) |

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
