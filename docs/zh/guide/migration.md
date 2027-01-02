# 从 0.x 迁移到 1.0

AIS 1.0 引入了**全显式命令体系**，彻底移除隐式模式猜测，统一了全部 84 个工具的命令形态，并新增结构化 `--json` 契约、跨平台 `--link-mode` 与轻量级 ESM 插件系统。

你现有的 `ai-rules-sync.json`、`ai-rules-sync.local.json` 与 `user.json`（`version: 1`）保持向后兼容。

## 破坏性 CLI 变更对照表

| 0.x 旧命令（已移除 / 隐藏） | AIS 1.0 新命令 | 说明 |
|---|---|---|
| `ais add <name>` | `ais <tool> <subtype> add <name>` 或 `ais <subtype> add <name> --tools <list>` | 移除顶层模式猜测 |
| `ais remove <name>` | `ais <tool> <subtype> remove <name>` 或 `ais <subtype> remove <name> --tools <list>` | 必须显式指定工具或广播组 |
| `ais user install` | `ais install -g`（或 `ais install --global` / `-u`） | 统一收口到 `ais install` |
| `ais cursor add <name>` | `ais cursor rules add <name>` | 旧单子类型快捷命令仅打印新命令提示并以非零退出 |
| `ais windsurf add <name>` | `ais windsurf rules add <name>` | 需显式写出子类型 |
| `ais cline add <name>` | `ais cline rules add <name>` | 需显式写出子类型 |
| `ais agents-md add .` | `ais agents-md file add .` | 需显式写出子类型 |

## 行为与 JSON 契约变更

- **严格配置校验**：JSON 格式损坏或 `version` 高于当前 AIS 支持版本的配置文件不再被静默当作空配置，而是以退出码 `2` 快速失败。
- **未知工具快速失败**：`ais add-all --tools <unknown>` 现在以退出码 `2` 失败，不再仅打印警告后跳过。
- **`ais status --json`**：移除了 `project.inferredMode` 字段；项目与用户段新增兼容性诊断信息，通过 `--target` 选中的仓库会附带 `selectedByTarget`。
- **`ais search --json`**：默认返回以资产为中心的分组结构；如需 0.x 的按适配器展开结构，请传入 `--by-adapter`。
- **项目外状态文件**：受管 `copy` / `hardlink` 状态文件从项目根目录的 `.dotany-state.json` 迁至 `~/.ais/state/<project-hash>.json`（旧文件自动迁移）。

## 更新现有脚本与 CI

将旧命令替换为显式 1.0 命令，并在 CI 中推荐开启 `--json` / `--dry-run`：

```bash
# CI 中恢复项目链接
ais install --json

# 新机器一键恢复用户级配置
ais install --global

# 为单个工具添加资产
ais cursor rules add react

# 将同一 skill 广播到多个工具
ais skills add code-review --tools claude,codex,cursor

# 体检链接健康度（有问题返回非零退出码）
ais doctor --json
```

## 声明最低 AIS 版本（`requiresAis`）

在团队项目或共享规则仓库中，可在 `ai-rules-sync.json` 中声明 `requiresAis`，当协作者运行旧版 AIS 时会收到明确的升级提示：

```json
{
  "version": 1,
  "requiresAis": ">=1.0.0"
}
```

## 1.0 新增能力速览

- **84 个已核验工具 / 241 个适配器**：由单一 A–Z 注册表统一生成 CLI（[支持的工具](/zh/reference/supported-tools)）
- **AI Agent 原生 CLI**：`--json`、`--dry-run`、`--no-input`、`0`–`4` 退出码、`ais schema`、`ais skill`（[AI Agent 与自动化](/zh/guide/ai-agents)）
- **跨平台 `--link-mode`**：`auto`、`symlink`、`junction`、`hardlink`、`copy`（[跨平台与链接模式](/zh/guide/link-modes)）
- **轻量级 ESM 插件**：自定义 Tool Adapter 与 10 个生命周期钩子，默认拒绝未信任项目插件（[ESM 插件系统](/zh/guide/plugins)）
