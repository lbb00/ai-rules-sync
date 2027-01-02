import os from 'os';
import path from 'path';
import fs from 'fs-extra';
import { execa } from 'execa';
import { afterEach, describe, expect, it } from 'vitest';
import { cursorRulesAdapter } from '../adapters/cursor-rules.js';
import { handleAdd, handleRemove } from '../commands/handlers.js';
import { resetRuntimeForTests } from '../cli/runtime.js';

const tempDirs: string[] = [];
async function makeTempDir(prefix: string): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  resetRuntimeForTests();
  while (tempDirs.length > 0) {
    const d = tempDirs.pop()!;
    await fs.remove(d).catch(() => {});
  }
});

const DIST_CLI = path.resolve(process.cwd(), 'dist/index.js');

async function setupEnv() {
  const root = await makeTempDir('ais-p1-cli-');
  const homeDir = path.join(root, 'home');
  const repoDir = path.join(root, 'rules-repo');
  const projDir = path.join(root, 'project');
  const stateDir = path.join(root, 'state');

  await fs.ensureDir(homeDir);
  await fs.ensureDir(path.join(repoDir, '.cursor/rules'));
  await fs.ensureDir(path.join(repoDir, 'claude/md'));
  await fs.ensureDir(projDir);
  await fs.ensureDir(stateDir);

  await fs.writeFile(path.join(repoDir, '.cursor/rules/demo.mdc'), 'demo-rule-content', 'utf8');
  await fs.writeFile(path.join(repoDir, 'claude/md/base.md'), 'claude-base-md', 'utf8');

  // Initialize git repo for ais git & import tests
  await execa('git', ['init'], { cwd: repoDir });
  await execa('git', ['config', 'user.email', 'test@example.com'], { cwd: repoDir });
  await execa('git', ['config', 'user.name', 'Test User'], { cwd: repoDir });
  await execa('git', ['add', '.'], { cwd: repoDir });
  await execa('git', ['commit', '-m', 'init'], { cwd: repoDir });

  // Write global ais config pointing to repoDir
  const configDir = path.join(homeDir, '.config', 'ai-rules-sync');
  await fs.ensureDir(configDir);
  await fs.writeJson(path.join(configDir, 'config.json'), {
    currentRepo: 'local-rules',
    repos: {
      'local-rules': {
        name: 'local-rules',
        url: repoDir,
        path: repoDir,
      },
    },
  });

  const env = {
    ...process.env,
    HOME: homeDir,
    AIS_CONFIG_HOME: configDir,
    XDG_CONFIG_HOME: path.join(homeDir, '.config'),
    DOTANY_STATE_DIR: stateDir,
    NO_COLOR: '1',
  };

  return { root, homeDir, repoDir, projDir, stateDir, env };
}

describe('P1 CLI & Sync Engine contracts (--link-mode, --user remove & dry-run, ais git --json)', () => {
  it('supports --link-mode copy end-to-end, persists in ai-rules-sync.json, rejects invalid values with exit code 2, and exposes in schema', async () => {
    const { projDir, env } = await setupEnv();

    // 1. Invalid --link-mode -> exit code 2
    const bad = await execa('node', [DIST_CLI, 'cursor', 'rules', 'add', 'demo', '--link-mode', 'bogus', '--json'], {
      cwd: projDir,
      env,
      reject: false,
    });
    expect(bad.exitCode).toBe(2);
    const badJson = JSON.parse(bad.stdout);
    expect(badJson.ok).toBe(false);
    expect(badJson.errors[0].code).toBe('INVALID_USAGE');

    // 2. Valid --link-mode copy -> materializes real copy & persists linkMode in ai-rules-sync.json
    const addRes = await execa('node', [DIST_CLI, 'cursor', 'rules', 'add', 'demo', '--link-mode', 'copy', '--json'], {
      cwd: projDir,
      env,
    });
    expect(addRes.exitCode).toBe(0);
    const addJson = JSON.parse(addRes.stdout);
    expect(addJson.ok).toBe(true);

    const targetPath = path.join(projDir, '.cursor/rules/demo.mdc');
    const st = await fs.lstat(targetPath);
    expect(st.isSymbolicLink()).toBe(false);
    expect(st.isFile()).toBe(true);
    expect(await fs.readFile(targetPath, 'utf8')).toBe('demo-rule-content');

    const cfg = await fs.readJson(path.join(projDir, 'ai-rules-sync.json'));
    expect(cfg.cursor.rules['demo.mdc'].linkMode).toBe('copy');

    // 3. remove --dry-run classifies managed-clean copy accurately (preview == execution)
    const dryRes = await execa('node', [DIST_CLI, 'cursor', 'rules', 'remove', 'demo.mdc', '--dry-run'], {
      cwd: projDir,
      env,
    });
    expect(dryRes.exitCode).toBe(0);
    expect(dryRes.stdout).toMatch(/remove managed copy/i);
    expect(await fs.pathExists(targetPath)).toBe(true);

    // 4. Actual remove deletes the clean managed copy
    const rmRes = await execa('node', [DIST_CLI, 'cursor', 'rules', 'remove', 'demo.mdc', '--json'], {
      cwd: projDir,
      env,
    });
    expect(rmRes.exitCode).toBe(0);
    expect(await fs.pathExists(targetPath)).toBe(false);

    // 5. schema --json & schema config --json expose --link-mode / linkMode
    const schemaRes = await execa('node', [DIST_CLI, 'schema', '--json'], { cwd: projDir, env });
    expect(schemaRes.exitCode).toBe(0);
    expect(schemaRes.stdout).toContain('--link-mode');

    const cfgSchemaRes = await execa('node', [DIST_CLI, 'schema', 'config', '--json'], { cwd: projDir, env });
    expect(cfgSchemaRes.exitCode).toBe(0);
    const cfgSchema = JSON.parse(cfgSchemaRes.stdout);
    const entryProps = cfgSchema.schemas.project.properties;
    expect(JSON.stringify(cfgSchema.schemas.project)).toContain('"linkMode"');
    expect(entryProps).toBeDefined();
  });

  it('removes clean managed copy in --user mode via DotfileManager while protecting user-modified copies', async () => {
    const { homeDir, repoDir, stateDir } = await setupEnv();
    const prevState = process.env.DOTANY_STATE_DIR;
    process.env.DOTANY_STATE_DIR = stateDir;
    try {
      const repo = { name: 'local-rules', url: repoDir, path: repoDir };
      // Add clean copy in user mode
      const addRes = await handleAdd(
        cursorRulesAdapter,
        { projectPath: homeDir, repo, isLocal: false, user: true, skipIgnore: true, suppressUserGuidance: true },
        'demo',
        undefined,
        { user: true, linkMode: 'copy' }
      );
      expect(addRes.linked).toBe(true);
      const targetPath = path.join(homeDir, '.cursor/rules/demo.mdc');
      expect((await fs.lstat(targetPath)).isSymbolicLink()).toBe(false);

      // Remove in user mode deletes the clean managed copy
      await handleRemove(cursorRulesAdapter, homeDir, 'demo.mdc', true);
      expect(await fs.pathExists(targetPath)).toBe(false);

      // Re-add as copy, then modify locally -> user-mode remove must preserve modified copy
      await handleAdd(
        cursorRulesAdapter,
        { projectPath: homeDir, repo, isLocal: false, user: true, skipIgnore: true, suppressUserGuidance: true },
        'demo',
        undefined,
        { user: true, linkMode: 'copy' }
      );
      await fs.writeFile(targetPath, 'user-custom-edit', 'utf8');
      await expect(handleRemove(cursorRulesAdapter, homeDir, 'demo.mdc', true)).rejects.toThrow(/local user modifications/i);
      expect(await fs.readFile(targetPath, 'utf8')).toBe('user-custom-edit');
    } finally {
      if (prevState === undefined) delete process.env.DOTANY_STATE_DIR;
      else process.env.DOTANY_STATE_DIR = prevState;
    }
  });

  it('ais git --json emits structured JSON on success and failure, and import --json keeps stdout clean', async () => {
    const { projDir, env } = await setupEnv();

    // 1. ais git status --short --json (success)
    const okRes = await execa('node', [DIST_CLI, 'git', 'status', '--short', '--json'], {
      cwd: projDir,
      env,
    });
    expect(okRes.exitCode).toBe(0);
    const okJson = JSON.parse(okRes.stdout);
    expect(okJson.ok).toBe(true);
    expect(okJson.command).toBe('git');
    expect(okJson.exitCode).toBe(0);
    expect(typeof okJson.stdout).toBe('string');
    expect(typeof okJson.stderr).toBe('string');

    // 2. ais git rev-parse --verify nonexistent --json (failure -> exit code 4)
    const failRes = await execa('node', [DIST_CLI, 'git', 'rev-parse', '--verify', 'no-such-ref-xyz', '--json'], {
      cwd: projDir,
      env,
      reject: false,
    });
    expect(failRes.exitCode).toBe(4);
    const failJson = JSON.parse(failRes.stdout);
    expect(failJson.ok).toBe(false);
    expect(failJson.command).toBe('git');
    expect(failJson.exitCode).not.toBe(0);
    expect(failJson.errors[0].code).toBe('GIT_ERROR');

    // 3. ais cursor rules import --json keeps stdout strictly valid JSON (no git stdout leak)
    const localRule = path.join(projDir, '.cursor/rules/imported.mdc');
    await fs.ensureDir(path.dirname(localRule));
    await fs.writeFile(localRule, 'fresh-local-rule', 'utf8');
    const impRes = await execa('node', [DIST_CLI, 'cursor', 'rules', 'import', 'imported.mdc', '--link-mode', 'copy', '--json'], {
      cwd: projDir,
      env,
    });
    expect(impRes.exitCode).toBe(0);
    const impJson = JSON.parse(impRes.stdout);
    expect(impJson.ok).toBe(true);
    expect(impJson.command).toBe('cursor.rules.import');
    expect((await fs.lstat(localRule)).isSymbolicLink()).toBe(false);
    expect(await fs.readFile(localRule, 'utf8')).toBe('fresh-local-rule');
  });
});
