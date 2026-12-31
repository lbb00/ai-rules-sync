# ESM 插件系统

AIS 1.0 提供轻量级 **ESM 插件系统**，支持两类扩展能力：

1. **自定义 Tool Adapter** — 无需修改 AIS 源码，即可为内部或私有 AI 编程工具声明目标同步路径。
2. **JS 生命周期钩子** — 在 `add`、`remove`、`install`、`update`、`import` 执行前后挂载自定义逻辑。

插件严格运行在应用层边界，无法绕过 `dotany` 路径安全校验（`assertSafeTargetPath`）、回滚不变式或单出口 CLI 错误处理。

## 编写插件

从 `ai-rules-sync/plugin` 导入 `definePlugin` 与类型定义：

```js
// ./ais-acme-plugin.mjs
import { definePlugin } from 'ai-rules-sync/plugin';

export default definePlugin({
  name: 'acme-ai-plugin',
  version: '1.0.0',

  // 1. 注册自定义 Tool Adapter（自动接入 CLI、schema、status、install）
  adapters: [
    {
      tool: 'acme-ai',
      subtype: 'rules',
      targetDir: '.acme/rules',
      mode: 'file',
      fileExtension: '.md',
      description: 'Acme 内部 AI 规则',
    },
    {
      tool: 'acme-ai',
      subtype: 'skills',
      targetDir: '.acme/skills',
      mode: 'directory',
      description: 'Acme 内部 AI 技能',
    },
  ],

  // 2. 挂载 JS 生命周期钩子
  hooks: {
    beforeAdd(ctx) {
      if (ctx.dryRun) {
        ctx.logger.info(`[acme] dry-run add for ${ctx.tool}/${ctx.subtype}`);
        return;
      }
      if (ctx.args?.name === 'deprecated-rule') {
        return {
          cancel: true,
          reason: 'deprecated-rule 已被团队策略禁止',
        };
      }
    },
    afterAdd(ctx) {
      ctx.logger.info(`[acme] added ${ctx.tool}/${ctx.subtype} in ${ctx.cwd}`);
    },
  },
});
```

如果插件需要接收配置参数 `options`，也可以默认导出工厂函数 `(options) => AisPlugin`：

```js
export default (options) => ({
  name: 'policy-guard',
  hooks: {
    beforeAdd(ctx) {
      const blocked = Array.isArray(options.blockedNames) ? options.blockedNames : [];
      if (blocked.includes(ctx.args?.name)) {
        return { cancel: true, reason: `策略拦截: ${ctx.args?.name}` };
      }
    },
  },
});
```

## 配置插件

在 `ai-rules-sync.json`、`ai-rules-sync.local.json` 或 `~/.config/ai-rules-sync/user.json` 中添加 `plugins` 数组：

```json
{
  "version": 1,
  "plugins": [
    "./ais-acme-plugin.mjs",
    {
      "resolve": "./policy-guard.mjs",
      "options": {
        "blockedNames": ["legacy-rule"]
      },
      "enabled": true
    }
  ]
}
```

相对路径按声明它的配置文件所在目录解析，同时也支持 `file://` URL 和 npm 包名。

## 安全信任模型（杜绝静默 RCE）

克隆陌生仓库时，仓库里的配置绝不会在未经授权的情况下静默执行代码：

| 配置来源 | 默认信任策略 |
|---|---|
| `~/.config/ai-rules-sync/user.json` | 默认信任 |
| `ai-rules-sync.local.json`（本地忽略） | 默认信任 |
| `ai-rules-sync.json`（仓库共享配置） | **默认跳过**，需显式授权 |

启用仓库 `ai-rules-sync.json` 中的插件有以下三种方式：

```bash
# 单次命令允许
ais --allow-plugins install

# 环境变量允许（例如 CI）
AIS_ALLOW_PLUGINS=1 ais install

# 持久化信任到 ~/.ais/trusted-plugins.json（默认按当前项目目录隔离）
ais plugin trust ./ais-acme-plugin.mjs
```

随时查看或撤销信任，或临时禁用全部插件：

```bash
ais plugin list --json
ais plugin untrust ./ais-acme-plugin.mjs
ais --no-plugins status --json
```

## 生命周期钩子参考

`AisPlugin.hooks` 支持以下钩子：

- `beforeAdd` / `afterAdd`
- `beforeRemove` / `afterRemove`
- `beforeInstall` / `afterInstall`
- `beforeUpdate` / `afterUpdate`
- `beforeImport` / `afterImport`

每个钩子都会收到 `HookContext`：

- `command`：`'add' | 'remove' | 'install' | 'update' | 'import'`
- `phase`：`'before' | 'after'`
- `cwd`、`userMode`、`dryRun`、`jsonMode`
- `tool?`、`subtype?`、`targetDir?`、`args?`、`results?`
- `logger`：请始终使用 `ctx.logger`（不要直接 `console.log`），确保 `--json` 模式下 stdout 保持纯净 JSON。

`before*` 钩子返回 `{ cancel: true, reason?: string }` 会在任何文件或配置改动前中止操作，并以退出码 `3`（`PLUGIN_ABORTED`）返回结构化错误。

### 生命周期钩子签名表（由 `src/plugins/types.ts` 自动生成）

<!-- AUTO-GENERATED:PLUGIN_HOOKS_ZH START -->
| 钩子 | 命令 | 阶段 | 可中止（`PLUGIN_ABORTED`） | 签名 |
|---|---|---|:---:|---|
| `beforeAdd` | `add` | `before` | ✅ | `beforeAdd?(ctx: HookContext): BeforeHookResult \| Promise<BeforeHookResult>;` |
| `afterAdd` | `add` | `after` | — | `afterAdd?(ctx: HookContext): void \| Promise<void>;` |
| `beforeRemove` | `remove` | `before` | ✅ | `beforeRemove?(ctx: HookContext): BeforeHookResult \| Promise<BeforeHookResult>;` |
| `afterRemove` | `remove` | `after` | — | `afterRemove?(ctx: HookContext): void \| Promise<void>;` |
| `beforeInstall` | `install` | `before` | ✅ | `beforeInstall?(ctx: HookContext): BeforeHookResult \| Promise<BeforeHookResult>;` |
| `afterInstall` | `install` | `after` | — | `afterInstall?(ctx: HookContext): void \| Promise<void>;` |
| `beforeUpdate` | `update` | `before` | ✅ | `beforeUpdate?(ctx: HookContext): BeforeHookResult \| Promise<BeforeHookResult>;` |
| `afterUpdate` | `update` | `after` | — | `afterUpdate?(ctx: HookContext): void \| Promise<void>;` |
| `beforeImport` | `import` | `before` | ✅ | `beforeImport?(ctx: HookContext): BeforeHookResult \| Promise<BeforeHookResult>;` |
| `afterImport` | `import` | `after` | — | `afterImport?(ctx: HookContext): void \| Promise<void>;` |
<!-- AUTO-GENERATED:PLUGIN_HOOKS_ZH END -->

## 公开 API 参考（由 `src/plugins/public.ts` 自动生成）

<!-- AUTO-GENERATED:PLUGIN_API_ZH START -->
| 导出符号（`ai-rules-sync/plugin`） | 类型 | 签名 / 字段 |
|---|---|---|
| `AisLifecycleHooks` | `interface` | `beforeAdd?, afterAdd?, beforeRemove?, afterRemove?, beforeInstall?, afterInstall?, beforeUpdate?, afterUpdate?, beforeImport?, afterImport?` |
| `AisPlugin` | `interface` | `name, version?, adapters?, hooks?, setup?` |
| `BeforeHookResult` | `type` | `void \| { cancel?: boolean; reason?: string; }` |
| `definePlugin` | `function` | `(plugin: AisPlugin) => AisPlugin` |
| `HookContext` | `interface` | `command, phase, cwd, userMode, dryRun, jsonMode, tool?, subtype?, targetDir?, args?, results?, logger` |
| `LifecycleCommand` | `type` | `'add' \| 'remove' \| 'install' \| 'update' \| 'import'` |
| `LifecycleHookName` | `type` | `\| 'beforeAdd' \| 'afterAdd' \| 'beforeRemove' \| 'afterRemove' \| 'beforeInstall' \| 'afterInstall' \| 'beforeUpdate' \| 'afterUpdate' \| 'beforeImport' \| 'afterImport'` |
| `PluginAdapterDefinition` | `interface` | `tool, subtype, targetDir, userTargetDir?, mode, defaultSourceDir?, fileName?, fileExtension?, knownSuffixes?, configPath?, linkMode?, description?, override?` |
| `PluginFactory` | `type` | `( options: Record<string, unknown> ) => AisPlugin \| Promise<AisPlugin>` |
| `PluginSetupContext` | `interface` | `cwd, options, logger, registerAdapter` |
<!-- AUTO-GENERATED:PLUGIN_API_ZH END -->
