# ESM Plugins

AIS 1.0 includes a lightweight **ESM plugin system** for two extension points:

1. **Custom Tool Adapters** — declare target paths for private or internal AI coding tools without modifying AIS source code.
2. **JS Lifecycle Hooks** — run JavaScript/TypeScript logic before or after `add`, `remove`, `install`, `update`, and `import`.

Plugins run strictly at the application layer and cannot bypass `dotany` target-path safety (`assertSafeTargetPath`), rollback invariants, or the CLI exit boundary.

## Authoring a Plugin

Import `definePlugin` and types from `ai-rules-sync/plugin`:

```js
// ./ais-acme-plugin.mjs
import { definePlugin } from 'ai-rules-sync/plugin';

export default definePlugin({
  name: 'acme-ai-plugin',
  version: '1.0.0',

  // 1. Register custom Tool Adapters (integrated into CLI, schema, status, install)
  adapters: [
    {
      tool: 'acme-ai',
      subtype: 'rules',
      targetDir: '.acme/rules',
      mode: 'file',
      fileExtension: '.md',
      description: 'Acme internal AI coding rules',
    },
    {
      tool: 'acme-ai',
      subtype: 'skills',
      targetDir: '.acme/skills',
      mode: 'directory',
      description: 'Acme internal AI skills',
    },
  ],

  // 2. Attach JS lifecycle hooks
  hooks: {
    beforeAdd(ctx) {
      if (ctx.dryRun) {
        ctx.logger.info(`[acme] dry-run add for ${ctx.tool}/${ctx.subtype}`);
        return;
      }
      if (ctx.args?.name === 'deprecated-rule') {
        return {
          cancel: true,
          reason: 'deprecated-rule is blocked by team policy',
        };
      }
    },
    afterAdd(ctx) {
      ctx.logger.info(`[acme] added ${ctx.tool}/${ctx.subtype} in ${ctx.cwd}`);
    },
  },
});
```

You can also export a **factory function** `(options) => AisPlugin` when your plugin accepts configuration via `options`:

```js
export default (options) => ({
  name: 'policy-guard',
  hooks: {
    beforeAdd(ctx) {
      const blocked = Array.isArray(options.blockedNames) ? options.blockedNames : [];
      if (blocked.includes(ctx.args?.name)) {
        return { cancel: true, reason: `Blocked by policy: ${ctx.args?.name}` };
      }
    },
  },
});
```

## Configuring Plugins

Add a `plugins` array to `ai-rules-sync.json`, `ai-rules-sync.local.json`, or `~/.config/ai-rules-sync/user.json`:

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

Relative paths are resolved relative to the config file that declares them. `file://` URLs and npm package specifiers are also supported.

## Security Trust Model (No Silent RCE)

Cloning an untrusted repository must never silently execute arbitrary code:

| Config source | Default trust |
|---|---|
| `~/.config/ai-rules-sync/user.json` | Trusted by default |
| `ai-rules-sync.local.json` (gitignored) | Trusted by default |
| `ai-rules-sync.json` (committed in repo) | **Skipped by default** until explicitly trusted |

To allow plugins declared in a repository's `ai-rules-sync.json`, choose one of:

```bash
# One-off per command
ais --allow-plugins install

# Environment variable (e.g. CI)
AIS_ALLOW_PLUGINS=1 ais install

# Persist trust in ~/.ais/trusted-plugins.json (scoped to current project)
ais plugin trust ./ais-acme-plugin.mjs
```

You can inspect or revoke trust at any time:

```bash
ais plugin list --json
ais plugin untrust ./ais-acme-plugin.mjs
ais --no-plugins status --json
```

## Lifecycle Hook Reference

Available hooks on `AisPlugin.hooks`:

- `beforeAdd` / `afterAdd`
- `beforeRemove` / `afterRemove`
- `beforeInstall` / `afterInstall`
- `beforeUpdate` / `afterUpdate`
- `beforeImport` / `afterImport`

Every hook receives a `HookContext`:

- `command`: `'add' | 'remove' | 'install' | 'update' | 'import'`
- `phase`: `'before' | 'after'`
- `cwd`, `userMode`, `dryRun`, `jsonMode`
- `tool?`, `subtype?`, `targetDir?`, `args?`, `results?`
- `logger`: always use `ctx.logger` instead of `console.log` so `--json` stdout remains 100% clean.

Returning `{ cancel: true, reason?: string }` from a `before*` hook aborts the operation cleanly with exit code `3` (`PLUGIN_ABORTED`) before any filesystem or config mutation occurs.

### Generated Lifecycle Hooks Table (from `src/plugins/types.ts`)

<!-- AUTO-GENERATED:PLUGIN_HOOKS_EN START -->
| Hook | Command | Phase | Can Cancel (`PLUGIN_ABORTED`) | Signature |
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
<!-- AUTO-GENERATED:PLUGIN_HOOKS_EN END -->

## Public API Reference (Generated from `src/plugins/public.ts`)

<!-- AUTO-GENERATED:PLUGIN_API_EN START -->
| Export (`ai-rules-sync/plugin`) | Kind | Signature / Fields |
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
<!-- AUTO-GENERATED:PLUGIN_API_EN END -->
