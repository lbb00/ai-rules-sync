# 故障排查与常见问题

遇到任何问题时，先运行这两条只读诊断命令：

```bash
ais env --json
ais doctor --user --json
```

## 按退出码快速定位

| 退出码 | 含义 | 首选排查动作 |
|---:|---|---|
| `1` | 一般运行时错误，或 `ais doctor` 发现 `missing` / `stale` 链接 | 运行 `ais install`（或 `ais install --global`）重建缺失链接 |
| `2` | 参数非法、未知工具/Profile、非法 `--link-mode`、配置损坏或 `NEEDS_INPUT` | 用 `ais schema` 核对合法参数；在 CI / 非 TTY 环境下移除 `-i` |
| `3` | 目标冲突（目标存在真实文件/目录、受管副本被本地改写，或 `PLUGIN_ABORTED`） | 检查目标文件；确认可覆盖时再加 `--force`，或检查插件 `before*` 钩子 |
| `4` | Git 操作、鉴权或网络失败 | 检查 SSH 密钥 / HTTPS 令牌；运行 `ais git status --json` 检查缓存仓库 |

## 常见问题

### Windows 创建符号链接失败（`EPERM`）

未开启开发者模式或无管理员权限的 Windows 会阻止创建原生符号链接。可使用默认的 `--link-mode auto`（自动降级为目录联接或受 SHA-256 保护的副本），或显式指定 `--link-mode copy`：

```bash
ais install --link-mode copy
```

详见[跨平台与链接模式](/zh/guide/link-modes)。

### 警告：项目插件未受信任而被跳过

出于安全设计，项目 `ai-rules-sync.json` 中声明的插件绝不会静默执行。审阅插件源码后，可通过以下任一方式显式放行：

```bash
ais plugin list --json
ais --allow-plugins install
ais plugin trust ./scripts/my-plugin.mjs
```

排障时若需彻底关闭所有插件：

```bash
ais --no-plugins doctor
```

### 克隆项目或调整仓库目录后出现失效软链接

用 `ais doctor` 扫描失效链接，再运行 `ais install` 按 `ai-rules-sync.json` 幂等重建：

```bash
ais doctor
ais install
```

### 提示需要指定仓库或用错了默认仓库

查看已注册的缓存仓库并切换当前默认仓库：

```bash
ais ls
ais use <repo-name>
```

### `ais install --global` 没有执行任何操作

检查当前用户配置路径与状态：

```bash
ais config user-path
ais status --user
```

### 受管副本触发冲突（`CONFLICT`，退出码 `3`）

如果你在本地修改了 `--link-mode copy` 同步出的文件，AIS 会通过 SHA-256 指纹检测到改动并拒绝静默覆盖。你可以先用 `ais <tool> <subtype> import <name> --force` 把改动同步回上游仓库，或确认放弃本地改动时显式传入 `--force`。

## 获取帮助

- 提 Issue 时请附上 `ais env` 的输出。
- 问题反馈：[github.com/lbb00/ai-rules-sync/issues](https://github.com/lbb00/ai-rules-sync/issues)。
