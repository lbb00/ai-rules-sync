# AI Rules Sync

<p align="center">
  <img src="./assets/readme/banner.svg" width="100%" alt="AIS：多个 Git 仓库克隆到本地全局缓存，再通过软链接同步到各个项目">
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/ai-rules-sync"><img src="https://badgen.net/npm/v/ai-rules-sync" alt="npm version"></a>
  <a href="https://github.com/lbb00/ai-rules-sync/blob/main/LICENSE"><img src="https://img.shields.io/github/license/lbb00/ai-rules-sync.svg" alt="Unlicense"></a>
  <a href="https://www.npmjs.com/package/ai-rules-sync"><img src="https://img.shields.io/npm/dw/ai-rules-sync.svg" alt="npm downloads"></a>
</p>

<p align="center">
  <a href="./README.md">English</a> ·
  <a href="./README_ZH.md">中文</a> ·
  <a href="https://lbb00.github.io/ai-rules-sync/zh/"><strong>在线文档</strong></a> ·
  <a href="./docs/zh/guide/migration.md">0.x → 1.0 迁移指南</a>
</p>

**AI Rules Sync（`ais`）** — 从多个 Git 仓库安装、组合、更新并发布原生 AI 编程资产（skills、rules、commands、agents、prompts 与指令文件），覆盖你的全部项目与机器。

> **AIS 是资产联邦工具，不是格式转换器。** 它原样保留你的原生文件，通过符号链接（及 Windows 跨平台降级策略）从本地 Git 缓存同步到各个项目。一次修改，处处生效。

---

## 为什么选择 AIS 1.0？

| 能力维度 | AIS 1.0 | 传统复制 / 格式转换工具 |
|---|---|---|
| **实时软链接 + 跨平台降级** | 上游更新即刻生效；Windows 自动按 `symlink → junction → copy` 降级 | 复制文件，每次修改后都得重新运行 |
| **多仓 → 多项目自由组合** | 单项目可混用公司仓、个人仓、社区仓，并按需重映射目录 | 往往一次只能服务单一来源或单一项目 |
| **原生资产、零锁定** | 不改写、不转译你的 skills、rules 或 `AGENTS.md` | 重写格式，容易丢失工具特有字段 |
| **AI Agent 原生 CLI** | `--json`、`--dry-run`、`--no-input`、`0`–`4` 退出码、`ais schema`、`ais skill` | 依赖人工交互式提示，易阻塞自动化 |
| **可扩展且经形式化验证** | 轻量级 ESM 插件（`ai-rules-sync/plugin`）、TLA+/TLC + Lean 4 + 模糊测试 + 防漂移护栏 | 缺乏形式化不变式与机械防漂移保障 |
| **84 个已核验工具 / 241 个适配器** | 严格按 A–Z 排序；每条路径均对照一手源码或官方文档核验 | 覆盖不全或依赖二手文档猜测 |

---

## 30 秒快速开始

### 1. 安装

```bash
npm install -g ai-rules-sync
```

macOS 可通过 Homebrew 安装：

```bash
brew tap lbb00/ai-rules-sync https://github.com/lbb00/ai-rules-sync
brew install ais
```

验证安装并可选开启命令行补全：

```bash
ais --version
ais env
ais completion install
```

### 2. 核心工作流

**在项目中链接资产**

```bash
cd your-project
ais cursor rules add react -t https://github.com/your-org/rules-repo.git

# 首次添加后会自动记住默认仓库，后续可省略 -t
ais cursor rules add vue
ais claude skills add code-review
ais copilot instructions add coding-standards
```

**将同一资产广播到多个工具或已保存的 profile**

```bash
ais skills add code-review --tools claude,codex,cursor
ais config profile set personal --tools claude,pi,codex
ais skills add code-review --profile personal --global
```

**团队协作、CI 或新机器一键恢复**

```bash
ais install            # 按 ai-rules-sync.json 恢复项目链接
ais install --global   # 按 ~/.config/ai-rules-sync/user.json 恢复个人全局配置
```

**将本地资产导入并发布回规则仓库**

```bash
ais cursor rules import my-custom-rule
ais cursor rules import my-custom-rule --push
```

---

## 工作原理

1. **克隆缓存** — Git 仓库缓存在 `~/.config/ai-rules-sync/repos/`（支持 `AIS_CONFIG_HOME` / `XDG_CONFIG_HOME`）。
2. **分层组合** — 项目通过三层 JSON 配置文件声明需要哪些仓库中的哪些资产。
3. **链接同步** — 项目直接以软链接（或指定 `--link-mode`）指向缓存，无需重复拷贝。
4. **集中更新** — 运行 `ais update` 拉取缓存仓库更新，所有已链接工作区立刻生效。

| 配置文件 | 作用域 | 是否提交到 Git |
|---|---|---|
| `ai-rules-sync.json` | 项目共享配置 | 是 |
| `ai-rules-sync.local.json` | 项目本地私有配置 | 否（自动加入 `.gitignore`） |
| `user.json`（`~/.config/ai-rules-sync/`） | 个人用户级配置（`--global` / `--user`） | 可选（dotfiles 仓库） |

| 命令模式 | 作用 |
|---|---|
| `ais <tool> <subtype> add <name>` | 将指定资产链接到当前项目（或加 `--global` 到用户目录） |
| `ais <subtype> add <name> --tools ...` | 按工具列表或 `--profile` 广播链接同一资产 |
| `ais <tool> <subtype> import <name>` | 将本地资产复制到规则仓库，并替换为受管链接 |
| `ais install [--global]` | 幂等重建配置中声明的所有链接 |
| `ais doctor [--user] [--remote]` | 体检链接健康度、冲突与远端同步状态 |

---

## AI Agent 原生 CLI

`ais` 同样面向 AI 编程 Agent 与 CI 流水线设计，保证脚本化调用稳定可预期。

- **`--json`** — `stdout` 仅输出结构化 JSON（包含错误），其余日志输出至 `stderr`；并自动启用 `--no-input`。
- **`--dry-run`** — 预览所有写入类命令的变更计划而不修改磁盘；配合 `--json` 返回完整 `actions` 列表。
- **`--no-input` / `--non-interactive`** — 绝不在 TTY 交互提示处卡死；交互式参数直接以退出码 `2`（`NEEDS_INPUT`）快速失败，Git 子进程自动注入 `GIT_TERMINAL_PROMPT=0`。
- **幂等安全** — 在已同步状态下重复执行 `add`、`init` 或 `install` 会安静返回 no-op（`changed: false`，退出码 `0`）。
- **自描述能力** — `ais schema [command...]`（别名 `ais --help --json`）输出实时命令树、A–Z 工具列表与配置 Schema；`ais skill` 可输出或安装内置 Agent 技能文件。

<!-- AUTO-GENERATED:EXIT_CODES_ZH START -->
| 退出码 | 名称 | 含义 |
|---:|---|---|
| `0` | `SUCCESS` | 命令成功（包含幂等 no-op 和成功的 `--dry-run`）。 |
| `1` | `GENERAL_ERROR` | 一般运行时错误，或 `ais doctor` 发现 `missing`/`stale` 条目。 |
| `2` | `INVALID_USAGE` | 参数/选项非法、未知工具或 profile、配置格式/版本不支持，或非交互模式下需要交互输入（`NEEDS_INPUT`）。 |
| `3` | `CONFLICT` | 目标冲突（目标路径存在真实文件/目录、`init` 冲突未加 `--force` 或 `doctor` 冲突）。绝不静默覆盖真实文件。 |
| `4` | `GIT_ERROR` | Git 操作、认证或远端网络失败（非交互模式下自动设置 `GIT_TERMINAL_PROMPT=0`）。 |
<!-- AUTO-GENERATED:EXIT_CODES_ZH END -->

```bash
ais cursor rules add react --dry-run --json
ais install --json
ais schema
ais skill
```

完整指南：[AI Agent 与自动化](./docs/zh/guide/ai-agents.md)。

---

## 跨平台链接模式（`--link-mode`）

底层 `dotany` 引擎支持在 `add`、`add-all`、`install` 与 `import` 上通过 `--link-mode <auto|symlink|junction|hardlink|copy>` 指定单目标链接策略（并可持久化为 `ai-rules-sync.json` 中的 `linkMode`）：

<!-- AUTO-GENERATED:LINK_MODES_ZH START -->
| 取值 | 行为 |
|---|---|
| `auto` *（默认）* | `symlink` → `junction`（Windows 目录）→ `copy`（文件与目录） |
| `symlink` | 仅使用符号链接 |
| `junction` | 仅使用 Windows 目录联接（仅目录） |
| `hardlink` | 显式启用硬链接（仅文件；按 inode `(dev, ino)` 追踪，上游更新源文件不会误报冲突） |
| `copy` | 独立副本，规范化 SHA-256 指纹存储在项目外的 `~/.ais/state/<project-hash>.json`（保护用户本地修改） |
<!-- AUTO-GENERATED:LINK_MODES_ZH END -->

```bash
ais cursor rules add react --link-mode copy
ais install --link-mode auto
```

完整指南：[跨平台与链接模式](./docs/zh/guide/link-modes.md)。

---

## 轻量级 ESM 插件系统

AIS 1.0 支持轻量级 ESM 插件（`import { definePlugin } from 'ai-rules-sync/plugin'`），用于注册**自定义声明式 Tool Adapter** 与 **JS 生命周期钩子**（覆盖 `add`、`remove`、`install`、`update`、`import` 的 `before*` / `after*`）。

- **默认拒绝信任护栏**：项目仓库 `ai-rules-sync.json` 中声明的插件**默认不会自动执行**，必须显式传入 `--allow-plugins`、设置 `AIS_ALLOW_PLUGINS=1`，或通过 `ais plugin trust <specifier>` 持久化按项目隔离的信任记录。
- **确定性排障**：随时可用 `--no-plugins` 全局禁用插件，或运行 `ais plugin list --json` 查看加载与跳过状态。

完整指南：[ESM 插件系统](./docs/zh/guide/plugins.md)。

---

## 形式化验证与防漂移护栏

1.0 同步引擎由三层互补验证保障，并在 CI 中接入「形式化模型 ↔ 代码实现 ↔ 文档」机械防漂移检查：

<!-- AUTO-GENERATED:VERIFICATION_SUMMARY_ZH START -->
| 层次 | 位置 | 结果 |
|---|---|---|
| 属性测试与有状态模糊测试（`fast-check` + Vitest） | [`src/__tests__/fuzz/`](./src/__tests__/fuzz) | 3 套模糊测试（18 项）；全仓 67 个 Vitest 文件 / 541 项测试 |
| TLA+ / TLC 模型检测 | [`SyncEngine.tla`](./verification/tla/SyncEngine.tla) 与 [`DotfileAnySync.tla`](./verification/tla/DotfileAnySync.tla) | `SyncEngine`：166,718 状态（31,519 唯一），6 项不变式；`DotfileAnySync`：1,641,081 状态（243,800 唯一），10 项不变式，均 0 违例 |
| Lean 4 机器检查证明 | [`verification/lean/`](./verification/lean) | 39 条定理，0 个 `sorry`（Lean v4.14.0） |
| 适配器一手源码核验 | [`verification/tool-source-audit.md`](./verification/tool-source-audit.md) | 84 个工具 / 241 个适配器，对照工具源码、安装包或官方文档核验 |
<!-- AUTO-GENERATED:VERIFICATION_SUMMARY_ZH END -->

```bash
npm run test:fuzz     # fast-check 属性测试与有状态模糊测试
npm run verify:tla    # TLC 模型检测（Java + tla2tools.jar）
npm run verify:lean   # Lean 4 lake build（0 sorry）
npm run check:drift   # 架构边界、模型契约、可追溯清单与文档防漂移检查
```

详情见：[形式化验证与防漂移](./docs/zh/reference/verification.md) · [架构与安全边界](./docs/zh/reference/architecture.md) · [`verification/README.md`](./verification/README.md)。

---

## 支持的工具（A–Z）

_下表由 `npm run docs:sync-tools` 根据 `docs/supported-tools.json` 自动生成。_

<!-- SUPPORTED_TOOLS_TABLE:START -->
| 工具 | rules | skills | commands | agents | AGENTS.md | tools | prompts | instructions |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| AdaL | — | ✅ | — | — | — | — | — | — |
| Aider | — | — | — | — | ✅ | — | — | — |
| AiderDesk | ✅ | ✅ | ✅ | ✅ | — | — | — | — |
| Amp | — | ✅ | — | — | ✅ | — | — | — |
| Antigravity CLI | ✅ | ✅ | ✅ | ✅ | — | — | — | — |
| Augment Code | ✅ | ✅ | ✅ | ✅ | — | — | — | — |
| Autohand Code CLI | — | ✅ | — | — | — | — | — | — |
| bb | — | ✅ | — | — | ✅ | — | — | — |
| Claude Code | ✅ | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Cline | ✅ | ✅ | ✅ | ✅ | — | — | — | — |
| CodeArts Agent | — | ✅ | — | — | — | — | — | — |
| CodeBuddy | ✅ | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Codebuff | — | — | — | — | ✅ | — | — | — |
| Codewhale | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Command Code | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Continue | ✅ | ✅ | — | ✅ | — | — | ✅ | — |
| Crush | — | ✅ | ✅ | — | ✅ | — | — | — |
| Cursor | ✅ | ✅ | ✅ | ✅ | — | — | — | — |
| Deep Agents | — | ✅ | — | ✅ | ✅ | — | — | — |
| DeepSeek Harness (dsh) | — | ✅ | — | — | ✅ | — | — | — |
| Devin | — | ✅ | — | ✅ | ✅ | — | — | — |
| Factory Droid | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Firebender | — | ✅ | — | — | — | — | — | — |
| ForgeCode | — | ✅ | — | — | ✅ | — | — | — |
| fx | — | ✅ | — | ✅ | ✅ | — | — | — |
| Gemini CLI | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Android Studio Gemini | — | ✅ | — | — | — | — | — | — |
| GitHub Copilot | — | ✅ | — | ✅ | — | — | ✅ | ✅ |
| GitHub Copilot CLI | — | ✅ | — | ✅ | — | — | — | — |
| GitLab Duo CLI | ✅ | ✅ | ✅ | ✅ | — | — | — | — |
| Goose | ✅ | ✅ | ✅ | ✅ | — | — | — | — |
| Grok Build | ✅ | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Hermes Agent | — | ✅ | — | — | ✅ | — | — | — |
| IBM Bob | ✅ | ✅ | ✅ | — | — | — | — | — |
| jcode | — | ✅ | — | — | — | — | — | — |
| JetBrains AI Assistant | ✅ | ✅ | — | — | — | — | — | — |
| JetBrains Junie | ✅ | ✅ | ✅ | ✅ | — | — | — | — |
| Kilo Code | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Kimchi | — | ✅ | — | — | — | — | — | — |
| Kimi Code CLI | — | ✅ | — | ✅ | ✅ | — | — | — |
| Kiro | ✅ | ✅ | — | ✅ | — | — | ✅ | — |
| Kode | — | ✅ | — | — | ✅ | — | — | — |
| Letta Code | — | ✅ | — | ✅ | — | — | — | — |
| Lingma | — | ✅ | — | — | — | — | — | — |
| MCPJam | — | ✅ | — | — | — | — | — | — |
| Meta Muse Code | — | ✅ | — | ✅ | ✅ | — | — | — |
| MiMo Code | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| MiniMax Code | — | ✅ | — | — | — | — | — | — |
| Mistral Vibe | — | ✅ | — | ✅ | — | — | ✅ | — |
| Mux | — | ✅ | — | — | — | — | — | — |
| Neovate | — | ✅ | — | — | — | — | — | — |
| Ona | — | ✅ | — | — | — | — | — | — |
| OpenAI Codex | ✅ | ✅ | — | ✅ | ✅ | — | ✅ | — |
| OpenBitFun | — | ✅ | — | ✅ | — | — | — | — |
| OpenClaw | — | ✅ | — | — | ✅ | — | — | — |
| OpenCode | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | — | — |
| OpenHands | ✅ | ✅ | — | ✅ | — | — | — | — |
| Pi Coding Agent | — | ✅ | — | — | ✅ | — | ✅ | — |
| Pochi | — | ✅ | — | — | — | — | — | — |
| Poolside Pool | — | ✅ | — | — | — | — | — | — |
| Qoder | ✅ | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Qoder CN | ✅ | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Qwen Code | ✅ | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Reasonix | — | ✅ | ✅ | — | ✅ | — | — | — |
| Replit | — | ✅ | — | — | ✅ | — | — | — |
| Roo Code | ✅ | ✅ | ✅ | — | ✅ | — | — | — |
| Rovo Dev CLI (Atlassian) | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Snowflake Cortex Code | — | ✅ | — | ✅ | ✅ | — | — | — |
| Tabnine CLI | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Takt | — | ✅ | ✅ | ✅ | — | — | — | — |
| Theia AI | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Trae | ✅ | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Trae CN | ✅ | ✅ | — | — | — | — | — | — |
| **通用** | — | — | — | — | ✅ | — | — | — |
| Warp | — | ✅ | — | — | ✅ | — | — | — |
| Windsurf | ✅ | ✅ | ✅ | — | — | — | — | — |
| WorkBuddy | — | ✅ | — | — | — | — | — | — |
| Xum | — | ✅ | — | ✅ | ✅ | — | — | — |
| ZCode | — | ✅ | ✅ | ✅ | ✅ | — | — | — |
| Zed | — | ✅ | — | — | ✅ | — | — | — |
| Zencoder | — | ✅ | — | — | — | — | — | — |
| Zenflow | — | ✅ | — | — | — | — | — | — |
| Zero | — | ✅ | — | ✅ | ✅ | — | — | — |
| Zoo Code | ✅ | ✅ | ✅ | — | ✅ | — | — | — |
<!-- SUPPORTED_TOOLS_TABLE:END -->

完整目录路径、同步模式与文件后缀见：[支持的工具参考](./docs/zh/reference/supported-tools.md)。

---

## 文档导航

- [快速开始](https://lbb00.github.io/ai-rules-sync/zh/guide/getting-started) · [核心概念](https://lbb00.github.io/ai-rules-sync/zh/guide/core-concepts)
- [AI Agent 与自动化](https://lbb00.github.io/ai-rules-sync/zh/guide/ai-agents) · [跨平台与链接模式](https://lbb00.github.io/ai-rules-sync/zh/guide/link-modes) · [ESM 插件系统](https://lbb00.github.io/ai-rules-sync/zh/guide/plugins)
- [从 0.x 迁移到 1.0](https://lbb00.github.io/ai-rules-sync/zh/guide/migration) · [故障排查与常见问题](https://lbb00.github.io/ai-rules-sync/zh/guide/troubleshooting)
- [CLI 命令参考](https://lbb00.github.io/ai-rules-sync/zh/reference/cli) · [配置参考](https://lbb00.github.io/ai-rules-sync/zh/reference/configuration) · [形式化验证](https://lbb00.github.io/ai-rules-sync/zh/reference/verification) · [架构与安全边界](https://lbb00.github.io/ai-rules-sync/zh/reference/architecture)
- [Issues](https://github.com/lbb00/ai-rules-sync/issues) · [npm](https://www.npmjs.com/package/ai-rules-sync)

## 许可证

[Unlicense](./LICENSE)
