# 架构与安全边界

AIS 1.0 采用严格的单向分层架构与机械化安全边界，每次提交均由 `npm run check:arch` 与 ESLint 自动校验。

## 单向分层架构

```text
entry (src/index.ts)          ← 唯一的 process.exit() 边界与 CLI 启动入口
  │
  ▼
cli (src/cli/*)               ← Commander 命令注册、广播组、终端格式化与 JSON 输出
  │
  ▼
commands (src/commands/*)     ← 用例编排（add、remove、install、add-all、lifecycle）
  │
  ▼
core / dotany / plugins       ← 同步引擎、三层配置合并、ESM 插件宿主、Shell 补全
  │
  ▼
adapters (src/adapters/*)     ← 84 工具 / 241 适配器的声明式 A–Z 注册表
  │
  ▼
infra (errors, logger, git,   ← 纯底层基础设施（严禁向上依赖）
       runtime, schema, utils)
```

## 机械架构护栏（`npm run check:arch`）

`scripts/check-architecture.mjs` 通过 TypeScript Compiler API 解析 `src/` 下所有非测试文件的 AST，强制执行四条不变式：

1. **零循环依赖**：对全仓依赖图运行 Tarjan 强连通分量（SCC）检测，循环数必须为 0。
2. **严格向下分层**：底层模块（`infra`、`adapters`、`dotany`、`core`、`plugins`、`commands`）严禁反向依赖上层（`cli`、`entry`）。
3. **单一退出边界**：仅允许在 `src/index.ts` 中调用 `process.exit()`；其余所有层一律抛出结构化错误（`AisError`、`PluginError` 等），统一映射为 `0`–`4` 语义退出码。
4. **核心层零原始 `console.*`**：`infra`、`adapters`、`dotany`、`plugin`、`plugins` 与 `core` 层必须使用可注入 `Logger`（`src/logger.ts`），确保 `--json` 下 `stdout` 零污染。

## 安全与信任边界

### 1. 文件系统隔离（`dotany`）

- 每个受管目标路径都经过 `assertSafeTargetPath` 校验，严格限制在项目根目录（或 `$HOME`）之内，拦截 `..` 与符号链接越界。
- 真实用户文件与被本地修改过的 `--link-mode copy` 副本绝不会被静默覆盖或删除（冲突返回退出码 `3`）。
- 受管 `copy`/`hardlink` 状态以原子方式写入项目外的 `~/.ais/state/<project-hash>.json`。

### 2. ESM 插件默认拒绝信任模型

- 声明在 `~/.config/ai-rules-sync/user.json` 与 `ai-rules-sync.local.json` 中的插件默认受信任（不随 Git 仓库传播）。
- 声明在项目 `ai-rules-sync.json` 中的插件**默认跳过且不会调用 `import()`**，避免克隆陌生仓库时触发静默代码执行。
- 用户必须通过 `--allow-plugins`（单次）、`AIS_ALLOW_PLUGINS=1`（环境变量）或 `ais plugin trust <specifier>`（基于 `realpath` 归一化按项目持久化至 `~/.ais/trusted-plugins.json`）显式放行。
- 插件注册的自定义 Adapter 同样经过 `dotany` 路径安全与回滚不变式，未声明 `override: true` 时不可覆盖内置工具。

### 3. 非交互 Git 安全

- 在非交互 / `--json` / CI 模式下，所有 Git 子进程自动注入 `GIT_TERMINAL_PROMPT=0` 与 `GCM_INTERACTIVE=never`，避免凭据提示阻塞 Agent 或流水线。

## 相关文档

- [1.0 架构审查基线](/architecture/review-1.0) — 完整重构前后架构评审报告
- [形式化验证与防漂移](/zh/reference/verification) — TLA+/TLC、Lean 4、模糊测试与防漂移护栏
- [ESM 插件系统指南](/zh/guide/plugins) — 编写与信任插件
