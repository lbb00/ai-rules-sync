# AI Agent 与自动化

AIS 1.0 从底层即面向 AI 编程 Agent、CI 流水线与脚本调用设计，而不仅仅是人类在终端中的交互工具。

## Agent 调用黄金法则

1. **始终传入 `--json`**：无论成功还是失败，`stdout` 都仅输出单一结构化 JSON，其余提示日志统一走 `stderr`，同时自动启用 `--no-input`。
2. **先预览再写入**：先运行 `--dry-run --json` 查看完整的 `actions` 执行计划，确认无误后再真正落盘。
3. **绝不传 `-i` / `--interactive`**：在非 TTY 或 `--no-input` 环境下，交互参数会以退出码 `2`（`NEEDS_INPUT`）快速失败。
4. **写入后体检**：运行 `ais doctor --json`（用户级加 `--user`）确认所有受管链接处于健康状态。
5. **实时自省能力**：通过 `ais schema` 读取当前安装版本的真实命令树和工具列表，避免硬编码。

## 非交互安全保障

满足以下任一条件时，AIS 会自动进入非交互模式：

- 传入 `--no-input` 或 `--non-interactive`
- 传入 `--json`
- 环境变量设置了 `CI=true`
- `stdin` 或 `stdout` 不是 TTY

在非交互模式下：

- AIS 绝不会在终端输入处阻塞挂起。
- 所有 Git 子进程自动注入 `GIT_TERMINAL_PROMPT=0` 与 `GCM_INTERACTIVE=never`，遇到鉴权缺失会立即以退出码 `4` 失败。
- 在已同步状态下重复执行 `add`、`init` 或 `install` 属于幂等 no-op（`changed: false`，退出码 `0`）。

## 语义退出码

<!-- AUTO-GENERATED:EXIT_CODES_ZH START -->
| 退出码 | 名称 | 含义 |
|---:|---|---|
| `0` | `SUCCESS` | 命令成功（包含幂等 no-op 和成功的 `--dry-run`）。 |
| `1` | `GENERAL_ERROR` | 一般运行时错误，或 `ais doctor` 发现 `missing`/`stale` 条目。 |
| `2` | `INVALID_USAGE` | 参数/选项非法、未知工具或 profile、配置格式/版本不支持，或非交互模式下需要交互输入（`NEEDS_INPUT`）。 |
| `3` | `CONFLICT` | 目标冲突（目标路径存在真实文件/目录、`init` 冲突未加 `--force` 或 `doctor` 冲突）。绝不静默覆盖真实文件。 |
| `4` | `GIT_ERROR` | Git 操作、认证或远端网络失败（非交互模式下自动设置 `GIT_TERMINAL_PROMPT=0`）。 |
<!-- AUTO-GENERATED:EXIT_CODES_ZH END -->

## 实时 Schema 自省（`ais schema`）

`ais schema`（及其别名 `ais --help --json`）输出实时命令树、全部 84 个工具（严格 A–Z）、广播命令组、全局选项、退出码以及项目/用户配置的 JSON Schema：

```bash
ais schema
ais schema skills add
ais schema config project
ais --help --json
```

## 内置 Agent Skill（`ais skill`）

AIS 内置了一份面向 AI Agent 的标准技能文件（`skills/ais/SKILL.md`）：

```bash
ais skill                              # 输出内置 SKILL.md 到 stdout
ais skill --install .claude/skills     # 直接安装到 Agent 的 skills 目录
```

## 推荐的 Agent 工作流

### 探测环境与当前配置状态

```bash
ais env --json
ais status --user --json
ais search --json
ais doctor --user --json
```

### 先预览再执行资产变更

```bash
ais cursor rules add react --dry-run --json
ais cursor rules add react --json
```

### 跨工具或按 Profile 广播

```bash
ais skills add code-review --tools claude,codex,cursor --dry-run --json
ais skills add code-review --tools claude,codex,cursor --json
ais skills add code-review --profile personal --global --json
```

### 结构化 Git 查询（`ais git --json`）

在当前规则仓库缓存中执行 Git 命令，成功与失败均返回结构化 JSON：

```bash
ais git status --short --json
```

## 下一步

- [CLI 命令参考](/zh/reference/cli) — 完整命令与参数清单
- [跨平台与链接模式](/zh/guide/link-modes) — 各操作系统下的 `--link-mode` 行为
- [ESM 插件系统](/zh/guide/plugins) — 在 CI 与 Agent 中安全使用 `--allow-plugins` 与 `--no-plugins`
