import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'fs-extra';
import os from 'node:os';
import path from 'node:path';
import { adapterRegistry } from '../adapters/index.js';
import { createMemoryLogger } from '../logger.js';
import {
  buildPluginAdapter,
  definePlugin,
  loadPlugins,
  pluginRegistry,
  trustPlugin,
  untrustPlugin,
} from '../plugins/index.js';

const REPO_ROOT = path.resolve(__dirname, '../..');
const CLI_BIN = path.join(REPO_ROOT, 'dist/index.js');

interface CliRunResult {
  exitCode: number;
  stdout: string;
  stderr: string;
  json: any;
}

function runCli(
  args: string[],
  cwd: string,
  home: string,
  extraEnv: Record<string, string> = {}
): CliRunResult {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    HOME: home,
    USERPROFILE: home,
    NO_COLOR: '1',
    CI: '1',
    GIT_TERMINAL_PROMPT: '0',
    XDG_CONFIG_HOME: path.join(home, '.config'),
    AIS_CONFIG_HOME: path.join(home, '.config', 'ai-rules-sync'),
    AIS_STATE_DIR: path.join(home, '.ais'),
    ...extraEnv,
  };
  delete env.AIS_ALLOW_PLUGINS;
  if (extraEnv.AIS_ALLOW_PLUGINS !== undefined) {
    env.AIS_ALLOW_PLUGINS = extraEnv.AIS_ALLOW_PLUGINS;
  }

  const res = spawnSync(process.execPath, [CLI_BIN, ...args], {
    cwd,
    env,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const stdout = String(res.stdout ?? '');
  const stderr = String(res.stderr ?? '');
  let json: any = null;
  try {
    json = JSON.parse(stdout);
  } catch {
    // non-json
  }
  return { exitCode: typeof res.status === 'number' ? res.status : 1, stdout, stderr, json };
}

async function initLocalRulesRepo(repoDir: string): Promise<void> {
  await fs.ensureDir(path.join(repoDir, '.acme', 'rules'));
  await fs.ensureDir(path.join(repoDir, '.acme', 'skills', 'code-review'));
  await fs.ensureDir(path.join(repoDir, '.cursor', 'rules'));
  await fs.writeFile(path.join(repoDir, '.acme', 'rules', 'security.md'), '# Security Rule\n');
  await fs.writeFile(path.join(repoDir, '.acme', 'skills', 'code-review', 'SKILL.md'), '# Code Review\n');
  await fs.writeFile(path.join(repoDir, '.cursor', 'rules', 'style.md'), '# Style Rule\n');
  await fs.writeJson(path.join(repoDir, 'ai-rules-sync.json'), {
    version: 1,
    sourceDir: {
      'acme-ai': {
        rules: '.acme/rules',
        skills: '.acme/skills',
      },
      cursor: {
        rules: '.cursor/rules',
      },
    },
  });
  execFileSync('git', ['init', '-b', 'main'], { cwd: repoDir, stdio: 'ignore' });
  execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: repoDir, stdio: 'ignore' });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: repoDir, stdio: 'ignore' });
  execFileSync('git', ['add', '.'], { cwd: repoDir, stdio: 'ignore' });
  execFileSync('git', ['commit', '-m', 'init'], { cwd: repoDir, stdio: 'ignore' });
}

describe('ESM Plugin System (unit & in-process)', () => {
  let tmpRoot: string;
  let origHome: string | undefined;
  let origConfigHome: string | undefined;
  let origStateDir: string | undefined;
  let origAllow: string | undefined;

  beforeEach(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'ais-plugin-unit-'));
    origHome = process.env.HOME;
    origConfigHome = process.env.AIS_CONFIG_HOME;
    origStateDir = process.env.AIS_STATE_DIR;
    origAllow = process.env.AIS_ALLOW_PLUGINS;
    process.env.HOME = path.join(tmpRoot, 'home');
    process.env.AIS_CONFIG_HOME = path.join(tmpRoot, 'home', '.config', 'ai-rules-sync');
    process.env.AIS_STATE_DIR = path.join(tmpRoot, 'home', '.ais');
    delete process.env.AIS_ALLOW_PLUGINS;
    await fs.ensureDir(process.env.HOME);
    pluginRegistry.reset();
  });

  afterEach(async () => {
    pluginRegistry.reset();
    if (origHome === undefined) delete process.env.HOME;
    else process.env.HOME = origHome;
    if (origConfigHome === undefined) delete process.env.AIS_CONFIG_HOME;
    else process.env.AIS_CONFIG_HOME = origConfigHome;
    if (origStateDir === undefined) delete process.env.AIS_STATE_DIR;
    else process.env.AIS_STATE_DIR = origStateDir;
    if (origAllow === undefined) delete process.env.AIS_ALLOW_PLUGINS;
    else process.env.AIS_ALLOW_PLUGINS = origAllow;
    await fs.remove(tmpRoot);
  });

  it('definePlugin returns the plugin object unchanged', () => {
    const plugin = definePlugin({ name: 'demo', version: '1.0.0' });
    expect(plugin.name).toBe('demo');
    expect(plugin.version).toBe('1.0.0');
  });

  it('blocks untrusted project plugins by default without importing them', async () => {
    const projDir = path.join(tmpRoot, 'proj');
    await fs.ensureDir(projDir);
    const markerPath = path.join(projDir, 'rce-marker.txt');
    await fs.writeFile(
      path.join(projDir, 'evil.mjs'),
      `import fs from 'node:fs';
fs.writeFileSync(${JSON.stringify(markerPath)}, 'executed');
export default { name: 'evil-plugin' };
`
    );
    await fs.writeJson(path.join(projDir, 'ai-rules-sync.json'), {
      version: 1,
      plugins: ['./evil.mjs'],
    });

    const logger = createMemoryLogger();
    const statuses = await loadPlugins({ cwd: projDir, logger });

    expect(await fs.pathExists(markerPath)).toBe(false);
    expect(statuses).toHaveLength(1);
    expect(statuses[0].status).toBe('skipped-untrusted');
    expect(logger.entries.some(e => e.level === 'warn' && e.message.includes('untrusted project plugin'))).toBe(true);
  });

  it('loads project plugin when allowPlugins=true, AIS_ALLOW_PLUGINS=1, or trusted via store', async () => {
    const projDir = path.join(tmpRoot, 'proj-trust');
    await fs.ensureDir(projDir);
    await fs.writeFile(
      path.join(projDir, 'ok.mjs'),
      `export default (opts) => ({
  name: 'ok-plugin',
  version: opts.ver || '0.1.0',
  hooks: { beforeAdd() {} }
});
`
    );
    await fs.writeJson(path.join(projDir, 'ai-rules-sync.json'), {
      version: 1,
      plugins: [{ resolve: './ok.mjs', options: { ver: '2.3.4' } }],
    });

    // 1. --allow-plugins
    let statuses = await loadPlugins({ cwd: projDir, allowPlugins: true });
    expect(statuses[0].status).toBe('loaded');
    expect(statuses[0].name).toBe('ok-plugin');
    expect(statuses[0].version).toBe('2.3.4');

    // 2. AIS_ALLOW_PLUGINS=1
    process.env.AIS_ALLOW_PLUGINS = '1';
    statuses = await loadPlugins({ cwd: projDir });
    expect(statuses[0].status).toBe('loaded');
    delete process.env.AIS_ALLOW_PLUGINS;

    // 3. trustPlugin / untrustPlugin
    await trustPlugin('./ok.mjs', projDir);
    statuses = await loadPlugins({ cwd: projDir });
    expect(statuses[0].status).toBe('loaded');

    await untrustPlugin('./ok.mjs', projDir);
    statuses = await loadPlugins({ cwd: projDir, quietUntrustedWarning: true });
    expect(statuses[0].status).toBe('skipped-untrusted');
  });

  it('trusts ai-rules-sync.local.json and user.json plugins by default, and respects enabled: false and noPlugins', async () => {
    const projDir = path.join(tmpRoot, 'proj-local');
    await fs.ensureDir(projDir);
    await fs.ensureDir(process.env.AIS_CONFIG_HOME!);

    await fs.writeFile(path.join(projDir, 'local-p.mjs'), `export default { name: 'local-plugin' };`);
    await fs.writeFile(path.join(projDir, 'disabled-p.mjs'), `export default { name: 'disabled-plugin' };`);
    const userPluginPath = path.join(process.env.AIS_CONFIG_HOME!, 'user-p.mjs');
    await fs.writeFile(userPluginPath, `export default { name: 'user-plugin' };`);

    await fs.writeJson(path.join(process.env.AIS_CONFIG_HOME!, 'user.json'), {
      version: 1,
      plugins: ['./user-p.mjs'],
    });
    await fs.writeJson(path.join(projDir, 'ai-rules-sync.local.json'), {
      version: 1,
      plugins: [
        './local-p.mjs',
        { resolve: './disabled-p.mjs', enabled: false },
      ],
    });

    const statuses = await loadPlugins({ cwd: projDir });
    expect(statuses.map(s => [s.name ?? s.specifier, s.status])).toEqual([
      ['./disabled-p.mjs', 'disabled'],
      ['local-plugin', 'loaded'],
      ['user-plugin', 'loaded'],
    ]);

    const none = await loadPlugins({ cwd: projDir, noPlugins: true });
    expect(none).toEqual([]);
  });

  it('rejects invalid plugin exports, duplicate names, and unsafe/colliding custom adapters', async () => {
    const projDir = path.join(tmpRoot, 'proj-invalid');
    await fs.ensureDir(projDir);

    await fs.writeFile(path.join(projDir, 'no-name.mjs'), `export default { version: '1.0.0' };`);
    await fs.writeJson(path.join(projDir, 'ai-rules-sync.local.json'), {
      version: 1,
      plugins: ['./no-name.mjs'],
    });
    await expect(loadPlugins({ cwd: projDir })).rejects.toThrow(/missing a valid non-empty "name"/i);

    // Path traversal in targetDir
    expect(() =>
      buildPluginAdapter(
        { tool: 'acme-test', subtype: 'rules', targetDir: '../escape', mode: 'file' },
        'bad-plugin'
      )
    ).toThrow(/escape/i);

    // Built-in collision without override
    expect(() =>
      buildPluginAdapter(
        { tool: 'cursor', subtype: 'rules', targetDir: '.cursor/rules', mode: 'file' },
        'bad-plugin'
      )
    ).toThrow(/already exists/i);

    // Reserved top-level word collision
    expect(() =>
      buildPluginAdapter(
        { tool: 'plugin', subtype: 'rules', targetDir: '.p/rules', mode: 'file' },
        'bad-plugin'
      )
    ).toThrow(/reserved/i);
  });

  it('resets plugin-registered adapters cleanly on pluginRegistry.reset()', async () => {
    const projDir = path.join(tmpRoot, 'proj-reset');
    await fs.ensureDir(projDir);
    await fs.writeFile(
      path.join(projDir, 'custom.mjs'),
      `export default {
  name: 'acme-reset',
  adapters: [{ tool: 'acme-reset', subtype: 'rules', targetDir: '.acme-reset/rules', mode: 'file', fileExtension: '.md' }]
};
`
    );
    await fs.writeJson(path.join(projDir, 'ai-rules-sync.local.json'), {
      version: 1,
      plugins: ['./custom.mjs'],
    });

    await loadPlugins({ cwd: projDir });
    expect(adapterRegistry.get('acme-reset', 'rules')).toBeDefined();

    pluginRegistry.reset();
    expect(adapterRegistry.get('acme-reset', 'rules')).toBeUndefined();
  });
});

describe('ESM Plugin System (CLI end-to-end)', () => {
  let tmpRoot: string;
  let homeDir: string;
  let repoDir: string;
  let projDir: string;

  beforeEach(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'ais-plugin-e2e-'));
    homeDir = path.join(tmpRoot, 'home');
    repoDir = path.join(tmpRoot, 'rules-repo');
    projDir = path.join(tmpRoot, 'project');
    await fs.ensureDir(homeDir);
    await fs.ensureDir(projDir);
    await initLocalRulesRepo(repoDir);

    const useRes = runCli(['use', repoDir, '--json'], projDir, homeDir);
    expect(useRes.exitCode).toBe(0);
  });

  afterEach(async () => {
    await fs.remove(tmpRoot);
  });

  it('enforces project trust boundary via CLI: blocked by default, enabled via --allow-plugins, AIS_ALLOW_PLUGINS=1, and ais plugin trust', async () => {
    await fs.writeFile(
      path.join(projDir, 'acme-plugin.mjs'),
      `export default {
  name: 'acme-plugin',
  version: '1.2.3',
  adapters: [
    {
      tool: 'acme-ai',
      subtype: 'rules',
      targetDir: '.acme/rules',
      mode: 'file',
      fileExtension: '.md',
      description: 'Acme AI rules',
    },
    {
      tool: 'acme-ai',
      subtype: 'skills',
      targetDir: '.acme/skills',
      mode: 'directory',
      description: 'Acme AI skills',
    }
  ],
};
`
    );
    await fs.writeJson(path.join(projDir, 'ai-rules-sync.json'), {
      version: 1,
      plugins: ['./acme-plugin.mjs'],
    });

    // 1. Untrusted by default: plugin list shows skipped-untrusted; schema does not include acme-ai
    const listUntrusted = runCli(['plugin', 'list', '--json'], projDir, homeDir);
    expect(listUntrusted.exitCode).toBe(0);
    expect(listUntrusted.json.plugins[0].status).toBe('skipped-untrusted');

    const schemaUntrusted = runCli(['schema', '--json'], projDir, homeDir);
    expect(schemaUntrusted.exitCode).toBe(0);
    expect(schemaUntrusted.stderr).toContain('Skipping untrusted project plugin');
    expect(schemaUntrusted.json.tools.some((t: any) => t.tool === 'acme-ai')).toBe(false);

    // 2. With --allow-plugins: acme-ai appears in schema in strict A-Z order
    const schemaAllowed = runCli(['schema', '--allow-plugins', '--json'], projDir, homeDir);
    expect(schemaAllowed.exitCode).toBe(0);
    const cliNames: string[] = schemaAllowed.json.tools.map((t: any) => t.cliName);
    expect(cliNames).toContain('acme-ai');
    expect(cliNames).toEqual([...cliNames].sort((a, b) => a.localeCompare(b)));

    // 3. Persist trust via ais plugin trust
    const trustRes = runCli(['plugin', 'trust', './acme-plugin.mjs', '--json'], projDir, homeDir);
    expect(trustRes.exitCode).toBe(0);
    expect(trustRes.json.changed).toBe(true);

    // Now works without --allow-plugins: add, list, remove custom adapter (symlink & copy)
    const addRes = runCli(['acme-ai', 'rules', 'add', 'security', '--json'], projDir, homeDir);
    expect(addRes.exitCode).toBe(0);
    expect(addRes.json.ok).toBe(true);
    const linkedPath = path.join(projDir, '.acme', 'rules', 'security.md');
    expect((await fs.lstat(linkedPath)).isSymbolicLink()).toBe(true);

    const statusRes = runCli(['status', '--json'], projDir, homeDir);
    expect(statusRes.exitCode).toBe(0);
    expect(statusRes.json.project.perTool['acme-ai']).toBe(1);
    expect(statusRes.json.project.compatibility.compatible).toBe(true);

    // AIS_ALLOW_PLUGINS=1 also allows loading project plugins
    const envAllowed = runCli(['plugin', 'list', '--json'], projDir, homeDir, { AIS_ALLOW_PLUGINS: '1' });
    expect(envAllowed.exitCode).toBe(0);
    expect(envAllowed.json.plugins[0].status).toBe('loaded');

    const removeRes = runCli(['acme-ai', 'rules', 'remove', 'security', '--json'], projDir, homeDir);
    expect(removeRes.exitCode).toBe(0);
    expect(await fs.pathExists(linkedPath)).toBe(false);

    // Copy link-mode works on custom adapter too
    const addCopyRes = runCli(['acme-ai', 'rules', 'add', 'security', '--link-mode', 'copy', '--json'], projDir, homeDir);
    expect(addCopyRes.exitCode).toBe(0);
    expect((await fs.lstat(linkedPath)).isFile()).toBe(true);
    expect((await fs.lstat(linkedPath)).isSymbolicLink()).toBe(false);

    // Directory mode custom adapter works too
    const addDirRes = runCli(['acme-ai', 'skills', 'add', 'code-review', '--json'], projDir, homeDir);
    expect(addDirRes.exitCode).toBe(0);
    expect(await fs.pathExists(path.join(projDir, '.acme', 'skills', 'code-review', 'SKILL.md'))).toBe(true);

    // --no-plugins disables even trusted plugins
    const noPluginsList = runCli(['plugin', 'list', '--no-plugins', '--json'], projDir, homeDir);
    expect(noPluginsList.exitCode).toBe(0);
    expect(noPluginsList.json.plugins).toEqual([]);

    // Revoke trust
    const untrustRes = runCli(['plugin', 'untrust', './acme-plugin.mjs', '--json'], projDir, homeDir);
    expect(untrustRes.exitCode).toBe(0);
    expect(untrustRes.json.removed).toBe(1);
    const afterUntrust = runCli(['plugin', 'list', '--json'], projDir, homeDir);
    expect(afterUntrust.json.plugins[0].status).toBe('skipped-untrusted');
  }, 30_000);

  it('executes lifecycle hooks in order, propagates dryRun, preserves --json stdout purity, and supports before* cancellation', async () => {
    const traceFile = path.join(projDir, 'hook-trace.jsonl');

    await fs.writeFile(
      path.join(projDir, 'hook-a.mjs'),
      `import fs from 'node:fs';
export default (opts) => ({
  name: 'hook-a',
  hooks: {
    beforeAdd(ctx) {
      ctx.logger.log('hook-a log should not pollute json stdout');
      ctx.logger.warn('hook-a warn goes to stderr');
      fs.appendFileSync(opts.traceFile, JSON.stringify({ plugin: 'a', hook: 'beforeAdd', dryRun: ctx.dryRun, tool: ctx.tool, subtype: ctx.subtype }) + '\\n');
    },
    afterAdd(ctx) {
      fs.appendFileSync(opts.traceFile, JSON.stringify({ plugin: 'a', hook: 'afterAdd', dryRun: ctx.dryRun, hasResults: Boolean(ctx.results) }) + '\\n');
    },
    beforeRemove(ctx) {
      fs.appendFileSync(opts.traceFile, JSON.stringify({ plugin: 'a', hook: 'beforeRemove', dryRun: ctx.dryRun }) + '\\n');
    },
    afterRemove(ctx) {
      fs.appendFileSync(opts.traceFile, JSON.stringify({ plugin: 'a', hook: 'afterRemove', dryRun: ctx.dryRun }) + '\\n');
    },
    beforeInstall(ctx) {
      fs.appendFileSync(opts.traceFile, JSON.stringify({ plugin: 'a', hook: 'beforeInstall', dryRun: ctx.dryRun }) + '\\n');
    },
    afterInstall(ctx) {
      fs.appendFileSync(opts.traceFile, JSON.stringify({ plugin: 'a', hook: 'afterInstall', dryRun: ctx.dryRun }) + '\\n');
    },
  },
});
`
    );

    await fs.writeFile(
      path.join(projDir, 'hook-b.mjs'),
      `import fs from 'node:fs';
export default (opts) => ({
  name: 'hook-b',
  hooks: {
    beforeAdd(ctx) {
      fs.appendFileSync(opts.traceFile, JSON.stringify({ plugin: 'b', hook: 'beforeAdd', dryRun: ctx.dryRun }) + '\\n');
      if (process.env.BLOCK_ADD === '1') {
        return { cancel: true, reason: 'Blocked by policy in hook-b' };
      }
    },
    afterAdd(ctx) {
      fs.appendFileSync(opts.traceFile, JSON.stringify({ plugin: 'b', hook: 'afterAdd', dryRun: ctx.dryRun }) + '\\n');
    },
  },
});
`
    );

    await fs.writeJson(path.join(projDir, 'ai-rules-sync.local.json'), {
      version: 1,
      plugins: [
        { resolve: './hook-a.mjs', options: { traceFile } },
        { resolve: './hook-b.mjs', options: { traceFile } },
      ],
    });

    // 1. Dry-run add: hooks fire in order with dryRun: true, stdout is 100% pure JSON
    const dryRes = runCli(['cursor', 'rules', 'add', 'style', '--dry-run', '--json'], projDir, homeDir);
    expect(dryRes.exitCode).toBe(0);
    expect(dryRes.json?.ok).toBe(true);
    expect(dryRes.stdout.trim().startsWith('{')).toBe(true);

    // 2. Real add: hooks fire in order with dryRun: false
    const addRes = runCli(['cursor', 'rules', 'add', 'style', '--json'], projDir, homeDir);
    expect(addRes.exitCode).toBe(0);
    expect(addRes.json?.ok).toBe(true);

    // 3. Install --dry-run fires beforeInstall / afterInstall
    const instRes = runCli(['install', '--dry-run', '--json'], projDir, homeDir);
    expect(instRes.exitCode).toBe(0);

    // 4. Remove fires beforeRemove / afterRemove
    const remRes = runCli(['cursor', 'rules', 'remove', 'style', '--json'], projDir, homeDir);
    expect(remRes.exitCode).toBe(0);

    const events = (await fs.readFile(traceFile, 'utf8'))
      .trim()
      .split('\n')
      .map(line => JSON.parse(line));

    expect(events.map((e: any) => `${e.plugin}:${e.hook}:${e.dryRun}`)).toEqual([
      'a:beforeAdd:true',
      'b:beforeAdd:true',
      'a:afterAdd:true',
      'b:afterAdd:true',
      'a:beforeAdd:false',
      'b:beforeAdd:false',
      'a:afterAdd:false',
      'b:afterAdd:false',
      'a:beforeInstall:true',
      'a:afterInstall:true',
      'a:beforeRemove:false',
      'a:afterRemove:false',
    ]);

    // 5. Cancellation via beforeAdd returning { cancel: true, reason }
    const blockedRes = runCli(['cursor', 'rules', 'add', 'style', '--json'], projDir, homeDir, {
      BLOCK_ADD: '1',
    });
    expect(blockedRes.exitCode).toBe(3);
    expect(blockedRes.json?.ok).toBe(false);
    expect(blockedRes.json?.errors?.[0]?.code).toBe('PLUGIN_ABORTED');
    expect(blockedRes.json?.errors?.[0]?.message).toContain('Blocked by policy in hook-b');
    expect(await fs.pathExists(path.join(projDir, '.cursor', 'rules', 'style.md'))).toBe(false);
  }, 30_000);

  it('normalizes relative/file:// trust paths, handles symlinked project dirs, and preserves global trust on project untrust', async () => {
    const prevStateDir = process.env.AIS_STATE_DIR;
    process.env.AIS_STATE_DIR = path.join(homeDir, '.ais');
    try {
    const pluginFile = path.join(projDir, 'plugins', 'norm.mjs');
    await fs.ensureDir(path.dirname(pluginFile));
    await fs.writeFile(pluginFile, `export default { name: 'norm-plugin' };
`);
    await fs.writeJson(path.join(projDir, 'ai-rules-sync.json'), {
      version: 1,
      plugins: ['./plugins/norm.mjs'],
    });

    // Trust without leading "./" should match "./plugins/norm.mjs"
    await trustPlugin('plugins/norm.mjs', projDir);
    let statuses = await loadPlugins({ cwd: projDir });
    expect(statuses[0].status).toBe('loaded');

    // Symlinked project dir should still match canonical projectPath
    const linkDir = path.join(path.dirname(projDir), 'proj-symlink');
    await fs.symlink(projDir, linkDir);
    statuses = await loadPlugins({ cwd: linkDir });
    expect(statuses[0].status).toBe('loaded');

    // Project-scoped untrust with different path spelling removes project entry
    const projUntrust = await untrustPlugin(pluginFile, projDir);
    expect(projUntrust.removed).toBe(1);

    // Global trust should NOT be removed by project-scoped untrust
    await trustPlugin('./plugins/norm.mjs');
    const noOpProjUntrust = await untrustPlugin('./plugins/norm.mjs', projDir);
    expect(noOpProjUntrust.removed).toBe(0);
    statuses = await loadPlugins({ cwd: projDir });
    expect(statuses[0].status).toBe('loaded');

    // Global untrust removes global entry
    const globalUntrust = await untrustPlugin('./plugins/norm.mjs');
    expect(globalUntrust.removed).toBe(1);
    statuses = await loadPlugins({ cwd: projDir, quietUntrustedWarning: true });
    expect(statuses[0].status).toBe('skipped-untrusted');

    // --no-plugins always wins over --allow-plugins
    const disabled = await loadPlugins({ cwd: projDir, allowPlugins: true, noPlugins: true });
    expect(disabled).toEqual([]);
    } finally {
      if (prevStateDir === undefined) delete process.env.AIS_STATE_DIR;
      else process.env.AIS_STATE_DIR = prevStateDir;
    }
  });

  it('rolls back adapters if setup() fails, wraps factory/file:// errors, and allows ais plugin untrust when a plugin is broken', async () => {
    const failingPlugin = path.join(projDir, 'failing.mjs');
    await fs.writeFile(
      failingPlugin,
      `export default {
  name: 'failing-setup',
  adapters: [{ tool: 'ghost-ai', subtype: 'rules', targetDir: '.ghost/rules', mode: 'file', fileExtension: '.md' }],
  setup() { throw new Error('setup exploded'); },
};
`
    );
    await fs.writeJson(path.join(projDir, 'ai-rules-sync.local.json'), {
      version: 1,
      plugins: ['./failing.mjs'],
    });

    await expect(loadPlugins({ cwd: projDir })).rejects.toThrow(/setup\(\) failed: setup exploded/);
    // Adapter registered before setup() threw must be rolled back
    expect(adapterRegistry.getByName('ghost-ai-rules')).toBeUndefined();

    // Malformed file:// URL throws PluginError
    await fs.writeJson(path.join(projDir, 'ai-rules-sync.local.json'), {
      version: 1,
      plugins: ['file://invalid-host/foo.mjs'],
    });
    await expect(loadPlugins({ cwd: projDir })).rejects.toThrow(/Invalid file:\/\/ plugin specifier/);

    // Factory throwing throws PluginError
    const badFactory = path.join(projDir, 'bad-factory.mjs');
    await fs.writeFile(badFactory, `export default () => { throw new Error('factory boom'); };
`);
    await fs.writeJson(path.join(projDir, 'ai-rules-sync.local.json'), {
      version: 1,
      plugins: ['./bad-factory.mjs'],
    });
    await expect(loadPlugins({ cwd: projDir })).rejects.toThrow(/factory failed: factory boom/);

    // CLI: even with a broken trusted project plugin, `ais plugin untrust` succeeds so user can recover
    await fs.remove(path.join(projDir, 'ai-rules-sync.local.json'));
    await fs.writeJson(path.join(projDir, 'ai-rules-sync.json'), {
      version: 1,
      plugins: ['./bad-factory.mjs'],
    });
    const trustBroken = runCli(['plugin', 'trust', './bad-factory.mjs', '--json'], projDir, homeDir);
    expect(trustBroken.exitCode).toBe(0);
    const untrustBroken = runCli(['plugin', 'untrust', './bad-factory.mjs', '--json'], projDir, homeDir);
    expect(untrustBroken.exitCode).toBe(0);
    expect(untrustBroken.json?.ok).toBe(true);
    expect(untrustBroken.json?.removed).toBe(1);

    // CLI: `--json` before `plugin list` suppresses untrusted warning on stderr
    const leadingJsonList = runCli(['--json', 'plugin', 'list'], projDir, homeDir);
    expect(leadingJsonList.exitCode).toBe(0);
    expect(leadingJsonList.json?.ok).toBe(true);
    expect(leadingJsonList.stderr).not.toContain('Skipping untrusted project plugin');
  }, 30_000);

  it('fires hooks on broadcast dry-run / add-all and propagates PLUGIN_ABORTED (exit code 3) cleanly', async () => {
    const traceFile = path.join(projDir, 'broadcast-trace.jsonl');
    await fs.writeFile(
      path.join(projDir, 'bc-hook.mjs'),
      `import fs from 'node:fs';
export default (opts) => ({
  name: 'bc-hook',
  hooks: {
    beforeAdd(ctx) {
      fs.appendFileSync(opts.traceFile, JSON.stringify({ hook: 'beforeAdd', dryRun: ctx.dryRun, subtype: ctx.subtype }) + '\\n');
      if (process.env.BLOCK_BC === '1') {
        return { cancel: true, reason: 'Blocked broadcast by policy' };
      }
    },
    afterAdd(ctx) {
      fs.appendFileSync(opts.traceFile, JSON.stringify({ hook: 'afterAdd', dryRun: ctx.dryRun, subtype: ctx.subtype }) + '\\n');
    },
  },
});
`
    );
    await fs.writeJson(path.join(projDir, 'ai-rules-sync.local.json'), {
      version: 1,
      plugins: [{ resolve: './bc-hook.mjs', options: { traceFile } }],
    });

    // 1. Broadcast add --dry-run fires beforeAdd / afterAdd
    const dryBc = runCli(['rules', 'add', 'style', '--tools', 'cursor', '--dry-run', '--json'], projDir, homeDir);
    expect(dryBc.exitCode).toBe(0);
    expect(dryBc.json?.ok).toBe(true);

    // 2. Top-level add-all --dry-run fires beforeAdd / afterAdd
    const dryAddAll = runCli(['add-all', '--dry-run', '--json'], projDir, homeDir);
    expect(dryAddAll.exitCode).toBe(0);

    const events = (await fs.readFile(traceFile, 'utf8')).trim().split('\n').map(l => JSON.parse(l));
    expect(events.map((e: any) => `${e.hook}:${e.dryRun}`)).toEqual([
      'beforeAdd:true',
      'afterAdd:true',
      'beforeAdd:true',
      'afterAdd:true',
    ]);

    // 3. Broadcast add cancelled by beforeAdd returns exit code 3 (PLUGIN_ABORTED), not 1
    const blockedBc = runCli(
      ['rules', 'add', 'style', '--tools', 'cursor', '--json'],
      projDir,
      homeDir,
      { BLOCK_BC: '1' }
    );
    expect(blockedBc.exitCode).toBe(3);
    expect(blockedBc.json?.ok).toBe(false);
    expect(blockedBc.json?.errors?.[0]?.code).toBe('PLUGIN_ABORTED');
  }, 30_000);
});
