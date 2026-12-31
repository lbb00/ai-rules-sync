# 快速开始

30 秒上手 AIS 1.0。

## 安装

### 通过 npm 安装（推荐）

```bash
npm install -g ai-rules-sync
```

### 通过 Homebrew 安装（macOS）

```bash
brew tap lbb00/ai-rules-sync https://github.com/lbb00/ai-rules-sync
brew install ais
```

### 验证安装与开启命令行补全

```bash
ais --version
ais env
ais completion install    # 可选：为 bash / zsh / fish 安装补全
```

## 30 秒核心工作流

### 1. 项目级同步（单工具）

```bash
cd your-project
ais cursor rules add react -t https://github.com/your-org/rules-repo.git

# 首次添加后会自动记住仓库，后续可省略 -t
ais cursor rules add vue
ais claude skills add code-review
ais copilot instructions add coding-standards
```

AIS 会在项目中创建指向本地 Git 缓存的符号链接，并把条目写入 `ai-rules-sync.json`。

### 2. 跨多工具一键广播

一条命令将同一个 skill、rule、command 或 agent 同步到多个 AI 工具：

```bash
ais skills add code-review --tools claude,codex,cursor
```

### 3. 用户级全局同步（`--global` 与 Profile）

把常用工具组合保存为命名 Profile，并同步到 `$HOME`：

```bash
ais config profile set personal --tools claude,pi,codex
ais skills add code-review --profile personal --global

# 换新电脑时一条命令恢复全部个人配置：
ais install --global
```

### 4. 加入团队项目或 CI

当项目已提交 `ai-rules-sync.json` 时，运行幂等恢复与健康检查：

```bash
git clone https://github.com/your-org/your-project.git
cd your-project
ais install
ais doctor
```

### 5. 将本地资产导入并发布到规则仓库

```bash
ais init my-rules
ais cursor rules import my-custom-rule
ais cursor rules import my-custom-rule --push
```

## 下一步

- [核心概念](/zh/guide/core-concepts) — 三层配置、缓存布局与资产子类型
- [AI Agent 与自动化](/zh/guide/ai-agents) — `--json`、`--dry-run`、`0`–`4` 退出码、`ais schema`、`ais skill`
- [跨平台与链接模式](/zh/guide/link-modes) — Windows 降级策略与 SHA-256 副本保护
- [ESM 插件系统](/zh/guide/plugins) — 自定义 Tool Adapter 与生命周期钩子
- [支持的工具](/zh/reference/supported-tools) — 84 个工具 / 241 个适配器（A–Z）
