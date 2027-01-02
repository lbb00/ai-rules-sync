# 核心概念

掌握以下五个核心概念，即可完整驾驭 AIS 1.0。

## 1. 单一事实来源（全局缓存 → 多项目）

所有规则仓库都是普通 Git 仓库，克隆一次存放在本地全局缓存中：

- 默认配置目录：`~/.config/ai-rules-sync/`
- 环境变量覆盖：优先读取 `AIS_CONFIG_HOME`，其次 `XDG_CONFIG_HOME`
- 仓库缓存路径：`<config-home>/repos/<repo-name>/`

各项目直接链接到缓存而非复制文件。运行一次 `ais update`，所有已链接项目即刻获得最新上游更新。

## 2. 全显式命令体系与资产子类型

AIS 1.0 绝不猜测你想操作哪个工具或哪种资产，所有适配器均显式寻址：

- **单工具操作**：`ais <tool> <subtype> <add|remove|import|install|add-all> [name]`
- **跨工具广播**：`ais <subtype> <add|remove|list> [name] --tools <list>|--profile <name>|--all`

84 个工具涵盖的常见子类型包括 `rules`、`skills`、`commands`、`agents`、`instructions`、`prompts`、`tools` 以及指令文件（`claude-md`、`gemini-md`、`agents-md`）。

## 3. 三层配置体系

| 配置文件 | 作用域 | 是否提交 Git | 用途 |
|---|---|---|---|
| `ai-rules-sync.json` | 项目共享 | 是 | 团队共用规则、skills、可选 `plugins` 与 `requiresAis` |
| `ai-rules-sync.local.json` | 项目私有 | 否（自动加入 `.gitignore`） | 个人在共享仓库里的私有规则与本地覆盖 |
| `user.json`（`<config-home>/user.json`） | 用户全局（`--global` / `--user`） | 可选（dotfiles） | 同步到 `$HOME` 的个人配置与受信任用户插件 |

## 4. 命名 Profile

Profile 用于保存常用的工具列表，让广播命令更简洁：

```bash
ais config profile set personal --tools claude,codex,cursor
ais config profile list
ais skills add code-review --profile personal
```

## 5. 跨平台链接模式与项目外状态

默认模式（`--link-mode auto`）在 macOS/Linux 上使用符号链接，在 Windows 上自动按 `symlink → junction → copy` 优雅降级。纯符号链接工作区零额外状态文件；受管 `copy` 与 `hardlink` 条目的元数据存储在项目目录外的 `~/.ais/state/<project-hash>.json`，保证项目 Git 工作区干净。

## 下一步

- [项目级同步](/zh/guide/project-level) 与 [用户级同步](/zh/guide/user-level)
- [多仓库组合](/zh/guide/multiple-repos) 与 [Monorepo 与自定义目录](/zh/guide/monorepo)
- [配置参考](/zh/reference/configuration)
