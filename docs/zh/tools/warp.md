# Warp

<!-- AUTO-GENERATED:TOOL_PATHS:warp START -->
| 类型 | 子类型 | 模式 | 项目路径 | 用户级路径覆盖 | 文件后缀 | 文档 |
|---|---|---|---|---|---|---|
| AGENTS.md | `md` | file | `.`（根目录） | — | `.md` | [文档](https://docs.warp.dev) |
| 技能 | `skills` | directory | `.agents/skills/` | — | — | [文档](https://docs.warp.dev) |
<!-- AUTO-GENERATED:TOOL_PATHS:warp END -->

## WARP.md

```bash
# 项目级：链接 ./WARP.md
ais warp md add WARP
ais warp md rm WARP
```

Warp 也支持 [AGENTS.md 标准](https://agents.md/)。如果想共用一份 `AGENTS.md`，请使用 `agents-md` 命令：

```bash
# 从仓库根目录添加 AGENTS.md
ais agents-md file add .

# 添加目录特定规则
ais agents-md file add src

# 移除
ais agents-md file rm .
```

## Skills

```bash
ais warp skills add my-skill
ais warp skills rm my-skill
ais warp skills install
```

## 安装全部

```bash
ais warp install
```

## 参考

- [Warp Rules 文档](https://docs.warp.dev/agent-platform/capabilities/rules)
- [Warp Skills 文档](https://docs.warp.dev/agent-platform/capabilities/skills)
