import { describe, it, expect, afterEach } from 'vitest';
import fs from 'fs-extra';
import os from 'os';
import path from 'path';
import { dotfile, FileSystemSource, JsonManifest } from '../dotany/index.js';
import { ConflictError, ExitCode } from '../errors.js';
import { adapterRegistry } from '../adapters/index.js';
import { handleRemove } from '../commands/handlers/remove.js';
import { buildAddPreviewRow } from '../cli/broadcast/preview.js';
import { previewInstallEntriesForAdapter } from '../commands/install/project.js';
import { execFileSync } from 'node:child_process';
import { setConfig } from '../config.js';

const tempDirs: string[] = [];

async function makeTempDir(prefix: string): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await fs.remove(dir).catch(() => {});
  }
});

describe('Codex review round-2 regressions', () => {
  it('propagates modified-copy removal conflicts from DotfileManager.remove() and handleRemove() without deleting .gitignore entries', async () => {
    const root = await makeTempDir('ais-r2-remove-conflict-');
    const sourceDir = path.join(root, 'repo', '.claude', 'rules');
    const projectDir = path.join(root, 'project');
    const stateDir = path.join(root, 'ais-state');
    await fs.ensureDir(sourceDir);
    await fs.ensureDir(projectDir);
    await fs.writeFile(path.join(sourceDir, 'foo.md'), 'upstream-v1', 'utf8');

    const prevStateDir = process.env.DOTANY_STATE_DIR;
    process.env.DOTANY_STATE_DIR = stateDir;
    try {
      // 1. Unit level: DotfileManager.remove() returns { removed: false, conflict: true }
      const manifest = new JsonManifest(path.join(root, 'manifest.json'));
      const mgr = dotfile.create({
        name: 'remove-conflict-unit',
        source: new FileSystemSource(sourceDir),
        targetRoot: projectDir,
        targetDir: '.claude/rules',
        manifest,
      });
      const added = await mgr.add('foo.md', { linkMode: 'copy' });
      expect(added.effectiveMode).toBe('copy');
      await fs.writeFile(added.targetPath, 'user-modified-locally', 'utf8');

      const rmOutcome = await mgr.remove('foo.md');
      expect(rmOutcome.removed).toBe(false);
      expect(rmOutcome.conflict).toBe(true);
      expect(await fs.readFile(added.targetPath, 'utf8')).toBe('user-modified-locally');
      expect(Object.keys(await manifest.readAll())).toContain('foo.md');

      // 2. CLI handler level: handleRemove() throws ConflictError and preserves .gitignore + config
      const project2 = path.join(root, 'project2');
      await fs.ensureDir(project2);
      const adapter = adapterRegistry.get('claude', 'rules')!;
      const repo = { name: 'local-repo', url: path.join(root, 'repo'), path: path.join(root, 'repo') };
      const linkRes = await adapter.link({
        projectPath: project2,
        name: 'foo',
        repo,
        linkMode: 'copy',
      });
      expect(linkRes.linked).toBe(true);
      const linkedTargetPath = path.join(project2, adapter.targetDir, linkRes.targetName);
      await adapter.addDependency(project2, 'foo', repo.url, undefined, false, undefined, 'copy');
      const gitignorePath = path.join(project2, '.gitignore');
      await fs.writeFile(gitignorePath, '.claude/rules/foo.md\n', 'utf8');

      // User modifies the managed copy locally
      await fs.writeFile(linkedTargetPath, 'user-private-edit', 'utf8');

      let caught: unknown;
      try {
        await handleRemove(adapter, project2, 'foo', false);
      } catch (err) {
        caught = err;
      }
      expect(caught).toBeInstanceOf(ConflictError);
      expect((caught as ConflictError).exitCode).toBe(ExitCode.CONFLICT);
      // Preserved file, .gitignore entry, and project config must all remain intact
      expect(await fs.readFile(linkedTargetPath, 'utf8')).toBe('user-private-edit');
      expect(await fs.readFile(gitignorePath, 'utf8')).toContain('.claude/rules/foo.md');
      const cfg = await fs.readJson(path.join(project2, 'ai-rules-sync.json'));
      expect(cfg.claude?.rules?.foo).toBeDefined();
    } finally {
      if (prevStateDir === undefined) delete process.env.DOTANY_STATE_DIR;
      else process.env.DOTANY_STATE_DIR = prevStateDir;
    }
  });

  it('resolves the actual suffixed target filename in buildAddPreviewRow for dry-run previews', async () => {
    const root = await makeTempDir('ais-r2-preview-suffix-');
    const repoDir = path.join(root, 'repo');
    await fs.ensureDir(path.join(repoDir, '.claude', 'rules'));
    await fs.writeFile(path.join(repoDir, '.claude', 'rules', 'foo.md'), '# Foo rule', 'utf8');

    const adapter = adapterRegistry.get('claude', 'rules')!;
    const repo = { name: 'r', url: repoDir, path: repoDir };
    const row = await buildAddPreviewRow(adapter, repo, 'foo', undefined, false);
    expect(row.hit).toBe(true);
    expect(row.targetName).toBe('foo.md');
    expect(row.targetPath).toBe(path.join('.claude/rules', 'foo.md'));
  });

  it('previewInstallEntriesForAdapter detects stale managed copies when repository source content changes', async () => {
    const root = await makeTempDir('ais-r2-install-freshness-');
    const configHome = path.join(root, 'config-home');
    const stateDir = path.join(root, 'ais-state');
    const repoDir = path.join(root, 'repo');
    const projectDir = path.join(root, 'project');
    await fs.ensureDir(path.join(repoDir, '.claude', 'rules'));
    await fs.ensureDir(projectDir);
    const srcFile = path.join(repoDir, '.claude', 'rules', 'fresh.md');
    await fs.writeFile(srcFile, 'upstream-v1', 'utf8');

    const prevConfigHome = process.env.AIS_CONFIG_HOME;
    const prevStateDir = process.env.DOTANY_STATE_DIR;
    process.env.AIS_CONFIG_HOME = configHome;
    process.env.DOTANY_STATE_DIR = stateDir;
    try {
      const repo = { name: 'fresh-repo', url: repoDir, path: repoDir };
      await setConfig({ repos: { 'fresh-repo': repo } });

      const adapter = adapterRegistry.get('claude', 'rules')!;
      const res = await adapter.link({
        projectPath: projectDir,
        name: 'fresh',
        repo,
        linkMode: 'copy',
      });
      expect(res.linked).toBe(true);
      await adapter.addDependency(projectDir, 'fresh', repoDir, undefined, false, undefined, 'copy');

      // 1. Source unchanged -> preview reports noop
      const reportClean = await previewInstallEntriesForAdapter(adapter, projectDir, { quiet: true });
      expect(reportClean.noop).toBe(1);
      expect(reportClean.linked).toBe(0);
      expect(reportClean.actions[0]?.status).toBe('noop');

      // 2. Source updated -> preview detects staleness and reports will-do
      await fs.writeFile(srcFile, 'upstream-v2-changed', 'utf8');
      const reportStale = await previewInstallEntriesForAdapter(adapter, projectDir, { quiet: true });
      expect(reportStale.noop).toBe(0);
      expect(reportStale.linked).toBe(1);
      expect(reportStale.actions[0]?.status).toBe('will-do');

      // 3. Source matches, but explicit --link-mode symlink override differs from existing copy -> will-do
      await fs.writeFile(srcFile, 'upstream-v1', 'utf8');
      const reportModeSwitch = await previewInstallEntriesForAdapter(adapter, projectDir, {
        quiet: true,
        linkMode: 'symlink',
      });
      expect(reportModeSwitch.noop).toBe(0);
      expect(reportModeSwitch.linked).toBe(1);
      expect(reportModeSwitch.actions[0]?.status).toBe('will-do');
    } finally {
      if (prevConfigHome === undefined) delete process.env.AIS_CONFIG_HOME;
      else process.env.AIS_CONFIG_HOME = prevConfigHome;
      if (prevStateDir === undefined) delete process.env.DOTANY_STATE_DIR;
      else process.env.DOTANY_STATE_DIR = prevStateDir;
    }
  });

  it('add --dry-run --json classifies clean managed copies as noop (not conflict) and switches mode as will-do', async () => {
    const root = await makeTempDir('ais-r3-add-dryrun-copy-');
    const configHome = path.join(root, 'config-home');
    const stateDir = path.join(root, 'ais-state');
    const repoDir = path.join(root, 'repo');
    const projectDir = path.join(root, 'project');
    await fs.ensureDir(path.join(repoDir, '.claude', 'rules'));
    await fs.ensureDir(projectDir);
    await fs.writeFile(path.join(repoDir, '.claude', 'rules', 'foo.md'), '# Foo v1', 'utf8');

    const distCli = path.resolve(__dirname, '../../dist/index.js');
    const env = { ...process.env, AIS_CONFIG_HOME: configHome, DOTANY_STATE_DIR: stateDir };

    execFileSync(process.execPath, [distCli, 'use', repoDir], { cwd: projectDir, env, encoding: 'utf8' });
    execFileSync(process.execPath, [distCli, 'claude', 'rules', 'add', 'foo', '--link-mode', 'copy', '--json'], {
      cwd: projectDir,
      env,
      encoding: 'utf8',
    });

    // Repeating with --link-mode copy --dry-run --json must succeed with noop (not TARGET_CONFLICT)
    const dryCopyOut = execFileSync(
      process.execPath,
      [distCli, 'claude', 'rules', 'add', 'foo', '--link-mode', 'copy', '--dry-run', '--json'],
      { cwd: projectDir, env, encoding: 'utf8' }
    );
    const dryCopy = JSON.parse(dryCopyOut);
    expect(dryCopy.ok).toBe(true);
    expect(dryCopy.exitCode).toBe(0);
    expect(dryCopy.actions[0]?.status).toBe('noop');

    // Switching to --link-mode symlink --dry-run --json must plan will-do
    const drySymlinkOut = execFileSync(
      process.execPath,
      [distCli, 'claude', 'rules', 'add', 'foo', '--link-mode', 'symlink', '--dry-run', '--json'],
      { cwd: projectDir, env, encoding: 'utf8' }
    );
    const drySymlink = JSON.parse(drySymlinkOut);
    expect(drySymlink.ok).toBe(true);
    expect(drySymlink.exitCode).toBe(0);
    expect(drySymlink.actions[0]?.status).toBe('will-do');
  });
});
