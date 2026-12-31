# AI Rules Sync

<p align="center">
  <img src="./assets/readme/banner-zh.svg" width="100%" alt="AIS：多个 Git 仓库克隆到全局缓存，再通过软链接同步到每个项目">
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/ai-rules-sync"><img src="https://badgen.net/npm/v/ai-rules-sync" alt="npm 版本"></a>
  <a href="https://github.com/lbb00/ai-rules-sync/blob/main/LICENSE"><img src="https://img.shields.io/github/license/lbb00/ai-rules-sync.svg" alt="Unlicense"></a>
  <a href="https://www.npmjs.com/package/ai-rules-sync"><img src="https://img.shields.io/npm/dw/ai-rules-sync.svg" alt="npm 下载量"></a>
</p>

<p align="center">
  <a href="./README.md">English</a> ·
  <a href="./README_ZH.md">中文</a> ·
  <a href="https://lbb00.github.io/ai-rules-sync/zh/"><strong>文档</strong></a>
</p>

**AI Rules Sync (AIS)** — 从多个 Git 仓库安装、组合、更新和发布原生 Agent 资产，同步到所有项目。

> **AIS 是资产联邦工具，不是格式转换器。** 文件保持原样 — skills、rules、commands、agents — 通过软链接同步。一处编辑，处处更新。

---

## 为什么是 AIS

| AIS | 其他工具 |
|---|---|
| **软链接** — 上游改动即时生效 | 复制文件 — 需要重新运行才能更新 |
| **多仓 → 多项目** — 每个项目按需组合并映射目录 | 一次只能处理一个项目 |
| **原生资产** — 不做格式转换 | 重写 / 重新生成你的文件 |
| **导入 → 发布 → 审核** 协作流程 | 只能单向消费 |
| **370 KB，5 个依赖** | 通常 10+ MB 及深层依赖树 |
| **Git 原生** — 兼容任何 Git remote | 绑定特定 registry 或 API |

AIS 与格式转换工具互补：用 AIS 管理和同步原生资产；需要改写格式时再用别的工具。

---

## 安装

```bash
npm install -g ai-rules-sync
```

macOS 可用 Homebrew：

```bash
brew tap lbb00/ai-rules-sync https://github.com/lbb00/ai-rules-sync
brew install ais
```

```bash
ais --version
ais completion install    # 可选：Tab 补全
```

---

## 快速开始

**使用仓库中的资产**

```bash
cd your-project
ais cursor add react -t https://github.com/your-org/rules-repo.git

# 第一次之后可以省略 -t
ais cursor add vue
ais copilot instructions add coding-standards
ais claude skills add code-review
```

**分享现有资产**

```bash
ais cursor rules import my-custom-rule
ais cursor rules import my-rule --push
```

**团队入职 / CI 恢复**

```bash
ais install    # 读取 ai-rules-sync.json
```

**个人配置（`--global`，别名 `--user`）**

```bash
ais config profile set personal --tools claude,pi,codex
ais skills add code-review --profile personal --global
ais install --global    # 新机器恢复
ais doctor --user --remote
```

---

## 工作原理

1. **克隆** — 仓库进入 `~/.config/ai-rules-sync/repos/`
2. **组合** — 每个项目从缓存里挑仓，并按需映射目录
3. **软链接** — 项目链接到缓存，不复制文件
4. **更新** — 缓存里 `git pull` 后，所有已链接项目立刻生效

| 文件 | 作用域 | 提交到 Git |
|------|--------|-----------|
| `ai-rules-sync.json` | 共享，单项目 | 是 |
| `ai-rules-sync.local.json` | 私有，单项目 | 否 |
| `user.json`（`~/.config/ai-rules-sync/`） | 个人，本机 | 可选（dotfiles） |

| 命令 | 作用 |
|------|------|
| `ais add` | 从仓库把资产链接进当前项目 |
| `ais import` | 把项目里的资产写入仓库，再用软链接替换原文件 |
| `ais install` | 按 `ai-rules-sync.json` 重建全部软链接 |

完整命令、配置结构和各工具指南见 **[文档](https://lbb00.github.io/ai-rules-sync/zh/)**。

---

## AI Agent 友好的 CLI

`ais` 不仅面向终端前的人，也面向 AI 编程 Agent 和 CI 调用。

- **`--json`** — 在 `stdout` 输出结构化结果（出错时也是 JSON），附带日志走 `stderr`。隐含 `--no-input`。
- **`--dry-run`** — 所有写操作命令（`add`、`remove`、`install`、`add-all`、`import`、`init`、`use`、`update`、`config repo remove/prune`）都可预览而不落盘；配合 `--json` 时以 `actions` 返回执行计划。
- **`--no-input` / `--non-interactive`** — 绝不阻塞等待输入。仅交互可用的参数会立即失败并返回退出码 `2`。当 `CI=true` 或 stdin/stdout 不是 TTY 时自动进入非交互模式，并为 Git 子进程注入 `GIT_TERMINAL_PROMPT=0`（以及 `GCM_INTERACTIVE=never`），避免卡在凭据提示。
- **幂等** — 已处于目标状态时重复执行 `add`、`init`、`install` 是空操作（`changed: false`，退出码 `0`）。
- **自描述** — `ais schema [command...]`（别名 `ais --help --json`）输出实时命令树、工具列表（A-Z）和配置 JSON Schema。
- **内置 skill** — `ais skill` 输出随包发布的 [`skills/ais/SKILL.md`](./skills/ais/SKILL.md)；`ais skill --install <dir>` 可安装给 Agent 使用。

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

---

## 跨平台链接降级（`--link-mode`）

底层 `dotany` 引擎支持按目标配置链接策略，可在 `add`、`add-all`、`install`、`import` 中通过 `--link-mode <auto|symlink|junction|hardlink|copy>` 指定（并持久化到 `ai-rules-sync.json` 的 `linkMode` 字段）：

- **`auto`（默认）**：`symlink` → `junction`（Windows 目录）→ `copy`（文件与目录）。纯软链工作区零额外状态文件。
- **`copy`**：在项目目录之外（`~/.ais/state/<project-hash>.json`）原子化存储规范化 SHA-256 指纹，不污染 `git status`，用户修改过的受管副本绝不被静默覆盖或误删。
- **`hardlink`** *（仅显式启用，限于文件）*：按 inode `(dev, ino)` 身份追踪而非快照哈希，上游规则仓更新源文件时不会误报漂移冲突。

---

## 轻量级 ESM 插件系统

AIS 1.0 支持轻量级 ESM 插件（`import { definePlugin } from 'ai-rules-sync/plugin'`），可注册**自定义 Tool Adapter**与 **JS 生命周期钩子**（覆盖 `add`、`remove`、`install`、`update`、`import` 的 `before*/after*`）。仓库 `ai-rules-sync.json` 中声明的插件默认不会静默执行，需通过 `--allow-plugins`、`AIS_ALLOW_PLUGINS=1` 或 `ais plugin trust <specifier>` 显式授权。详见 [docs/zh/guide/plugins.md](./docs/zh/guide/plugins.md)。

## 形式化验证与高强度测试

1.0 同步引擎由三层互补手段校验，并对每个适配器路径做了一手核验：

<!-- AUTO-GENERATED:VERIFICATION_SUMMARY_ZH START -->
| 层次 | 位置 | 结果 |
|---|---|---|
| 属性测试与有状态模糊测试（`fast-check` + Vitest） | [`src/__tests__/fuzz/`](./src/__tests__/fuzz) | 3 套模糊测试（18 项）；全仓 67 个 Vitest 文件 / 538 项测试 |
| TLA+ / TLC 模型检测 | [`SyncEngine.tla`](./verification/tla/SyncEngine.tla) 与 [`DotfileAnySync.tla`](./verification/tla/DotfileAnySync.tla) | `SyncEngine`：166,718 状态（31,519 唯一），6 项不变式；`DotfileAnySync`：1,641,081 状态（243,800 唯一），10 项不变式，均 0 违例 |
| Lean 4 机器检查证明 | [`verification/lean/`](./verification/lean) | 39 条定理，0 个 `sorry`（Lean v4.14.0） |
| 适配器一手源码核验 | [`verification/tool-source-audit.md`](./verification/tool-source-audit.md) | 84 个工具 / 241 个适配器，对照工具源码、安装包或官方文档核验 |
<!-- AUTO-GENERATED:VERIFICATION_SUMMARY_ZH END -->

```bash
pnpm run test:fuzz      # fast-check 属性与模糊测试
pnpm run verify:tla     # TLC 模型检测（需要 Java + tla2tools.jar）
pnpm run verify:lean    # Lean 4 lake build
pnpm run verify:all     # 三者全部运行
```

详见：[形式化验证](https://lbb00.github.io/ai-rules-sync/zh/reference/verification) · [`verification/README.md`](./verification/README.md)。

---

## 支持的工具

_此表由 `docs/supported-tools.json` 通过 `npm run docs:sync-tools` 自动生成。_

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

[完整目录参考](./docs/reference/supported-tools.md) — 源路径、模式、后缀和文档链接。User 模式（`--user`）把个人配置同步到 `$HOME`。

---

## 了解更多

- [快速开始](https://lbb00.github.io/ai-rules-sync/zh/guide/getting-started)
- [核心概念](https://lbb00.github.io/ai-rules-sync/zh/guide/core-concepts)
- [多仓库](https://lbb00.github.io/ai-rules-sync/zh/guide/multiple-repos)
- [形式化验证](https://lbb00.github.io/ai-rules-sync/zh/reference/verification)
- [CLI 参考](https://lbb00.github.io/ai-rules-sync/zh/reference/cli)
- [配置](https://lbb00.github.io/ai-rules-sync/zh/reference/configuration)
- [Issues](https://github.com/lbb00/ai-rules-sync/issues) · [npm](https://www.npmjs.com/package/ai-rules-sync)

## License

[Unlicense](./LICENSE)
