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
import { runDoctor } from '../commands/doctor.js';
import { execFileSync } from 'node:child_process';
import { setConfig } from '../config.js';
import { loadPlugins, pluginRegistry } from '../plugins/index.js';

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

    // Switching active repository to repo B must report will-do (not noop) even when mode matches
    const repoB = path.join(root, 'repo-b');
    await fs.ensureDir(path.join(repoB, '.claude', 'rules'));
    await fs.writeFile(path.join(repoB, '.claude', 'rules', 'foo.md'), '# Foo from B', 'utf8');
    execFileSync(process.execPath, [distCli, 'use', repoB], { cwd: projectDir, env, encoding: 'utf8' });
    const drySwitchRepoOut = execFileSync(
      process.execPath,
      [distCli, 'claude', 'rules', 'add', 'foo', '--link-mode', 'copy', '--dry-run', '--json'],
      { cwd: projectDir, env, encoding: 'utf8' }
    );
    const drySwitchRepo = JSON.parse(drySwitchRepoOut);
    expect(drySwitchRepo.ok).toBe(true);
    expect(drySwitchRepo.changed).toBe(true);
    expect(drySwitchRepo.actions[0]?.status).toBe('will-do');
  });

  it('previewInstallEntriesForAdapter does not run git pull on directory-mode repositories during --dry-run', async () => {
    const root = await makeTempDir('ais-r4-dryrun-no-pull-');
    const configHome = path.join(root, 'config-home');
    const stateDir = path.join(root, 'ais-state');
    const bareRemote = path.join(root, 'remote.git');
    const workSeed = path.join(root, 'seed');
    const localClone = path.join(root, 'local-clone');
    const projectDir = path.join(root, 'project');
    await fs.ensureDir(projectDir);

    const gitEnv = {
      ...process.env,
      GIT_AUTHOR_NAME: 'Test',
      GIT_AUTHOR_EMAIL: 'test@example.com',
      GIT_COMMITTER_NAME: 'Test',
      GIT_COMMITTER_EMAIL: 'test@example.com',
    };
    execFileSync('git', ['init', '--bare', bareRemote], { env: gitEnv });
    execFileSync('git', ['clone', bareRemote, workSeed], { env: gitEnv });
    await fs.ensureDir(path.join(workSeed, '.claude', 'skills', 'my-skill'));
    await fs.writeFile(path.join(workSeed, '.claude', 'skills', 'my-skill', 'SKILL.md'), 'v1', 'utf8');
    execFileSync('git', ['add', '.'], { cwd: workSeed, env: gitEnv });
    execFileSync('git', ['commit', '-m', 'v1'], { cwd: workSeed, env: gitEnv });
    execFileSync('git', ['push', 'origin', 'HEAD'], { cwd: workSeed, env: gitEnv });

    // Clone into localClone at v1
    execFileSync('git', ['clone', bareRemote, localClone], { env: gitEnv });

    const prevConfigHome = process.env.AIS_CONFIG_HOME;
    const prevStateDir = process.env.DOTANY_STATE_DIR;
    process.env.AIS_CONFIG_HOME = configHome;
    process.env.DOTANY_STATE_DIR = stateDir;
    try {
      const repo = { name: 'skills-repo', url: bareRemote, path: localClone };
      await setConfig({ repos: { 'skills-repo': repo } });

      const skillsAdapter = adapterRegistry.get('claude', 'skills')!;
      const linked = await skillsAdapter.link({
        projectPath: projectDir,
        name: 'my-skill',
        repo,
      });
      expect(linked.linked).toBe(true);
      await skillsAdapter.addDependency(projectDir, 'my-skill', bareRemote);

      // Push a v2 commit to bareRemote AFTER initial link (localClone is now behind upstream at v1)
      const headBefore = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: localClone, encoding: 'utf8' }).trim();
      await fs.writeFile(path.join(workSeed, '.claude', 'skills', 'my-skill', 'SKILL.md'), 'v2-upstream', 'utf8');
      execFileSync('git', ['add', '.'], { cwd: workSeed, env: gitEnv });
      execFileSync('git', ['commit', '-m', 'v2'], { cwd: workSeed, env: gitEnv });
      execFileSync('git', ['push', 'origin', 'HEAD'], { cwd: workSeed, env: gitEnv });

      const report = await previewInstallEntriesForAdapter(skillsAdapter, projectDir, { quiet: true });
      expect(report.noop).toBe(1);
      expect(report.conflicts).toEqual([]);

      // localClone HEAD must NOT have been advanced by git pull during dry-run!
      const headAfter = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: localClone, encoding: 'utf8' }).trim();
      expect(headAfter).toBe(headBefore);
      expect(await fs.readFile(path.join(localClone, '.claude', 'skills', 'my-skill', 'SKILL.md'), 'utf8')).toBe('v1');
    } finally {
      if (prevConfigHome === undefined) delete process.env.AIS_CONFIG_HOME;
      else process.env.AIS_CONFIG_HOME = prevConfigHome;
      if (prevStateDir === undefined) delete process.env.DOTANY_STATE_DIR;
      else process.env.DOTANY_STATE_DIR = prevStateDir;
    }
  });

  it('add --target <unregistered-local-path> --dry-run does not mutate global config, and broadcast add --dry-run detects unmanaged conflicts with exit code 3', async () => {
    const root = await makeTempDir('ais-r5-dryrun-readonly-conflict-');
    const configHome = path.join(root, 'config-home');
    const stateDir = path.join(root, 'ais-state');
    const repoDir = path.join(root, 'unregistered-repo');
    const projectDir = path.join(root, 'project');
    await fs.ensureDir(path.join(repoDir, '.claude', 'rules'));
    await fs.ensureDir(path.join(repoDir, '.claude', 'skills', 'foo'));
    await fs.writeFile(path.join(repoDir, '.claude', 'rules', 'bar.md'), '# Bar', 'utf8');
    await fs.writeFile(path.join(repoDir, '.claude', 'skills', 'foo', 'SKILL.md'), '# Foo skill', 'utf8');
    await fs.ensureDir(path.join(projectDir, '.claude', 'skills', 'foo'));
    await fs.writeFile(path.join(projectDir, '.claude', 'skills', 'foo', 'SKILL.md'), 'unmanaged-user-skill', 'utf8');

    const distCli = path.resolve(__dirname, '../../dist/index.js');
    const env = { ...process.env, AIS_CONFIG_HOME: configHome, DOTANY_STATE_DIR: stateDir };

    // 1. --target <unregistered-local-path> with --dry-run must NOT write global config.json
    const dryDirectOut = execFileSync(
      process.execPath,
      [distCli, '--target', repoDir, 'claude', 'rules', 'add', 'bar', '--dry-run', '--json'],
      { cwd: projectDir, env, encoding: 'utf8' }
    );
    const dryDirect = JSON.parse(dryDirectOut);
    expect(dryDirect.ok).toBe(true);
    expect(dryDirect.actions[0]?.status).toBe('will-do');
    expect(await fs.pathExists(path.join(configHome, 'config.json'))).toBe(false);

    // 2. Broadcast skills add --dry-run --json must detect unmanaged .claude/skills/foo and exit with code 3
    let exitStatus = 0;
    let stdout = '';
    try {
      execFileSync(
        process.execPath,
        [distCli, '--target', repoDir, 'skills', 'add', 'foo', '--tools', 'claude', '--dry-run', '--json'],
        { cwd: projectDir, env, encoding: 'utf8' }
      );
    } catch (err: any) {
      exitStatus = err.status;
      stdout = String(err.stdout ?? '');
    }
    expect(exitStatus).toBe(ExitCode.CONFLICT);
    const dryBroadcast = JSON.parse(stdout);
    expect(dryBroadcast.ok).toBe(false);
    expect(dryBroadcast.exitCode).toBe(ExitCode.CONFLICT);
    expect(dryBroadcast.results[0]?.action).toBe('skip: conflict');
    expect(dryBroadcast.errors[0]?.code).toBe('TARGET_CONFLICT');
    // Still zero mutation of global config.json
    expect(await fs.pathExists(path.join(configHome, 'config.json'))).toBe(false);

    // 3. Broadcast skills add-all --target <unregistered> --dry-run must detect unmanaged conflicts (exit 3) AND NOT mutate global config.json
    let addAllExitStatus = 0;
    let addAllStdout = '';
    try {
      execFileSync(
        process.execPath,
        [distCli, '--target', repoDir, 'skills', 'add-all', '--tools', 'claude', '--dry-run', '--json'],
        { cwd: projectDir, env, encoding: 'utf8' }
      );
    } catch (err: any) {
      addAllExitStatus = err.status;
      addAllStdout = String(err.stdout ?? '');
    }
    expect(addAllExitStatus).toBe(ExitCode.CONFLICT);
    const dryAddAll = JSON.parse(addAllStdout);
    expect(dryAddAll.dryRun).toBe(true);
    expect(dryAddAll.ok).toBe(false);
    expect(dryAddAll.exitCode).toBe(ExitCode.CONFLICT);
    expect(dryAddAll.installed).toBe(0);
    expect(dryAddAll.rows[0]?.action).toBe('skip: conflict');
    expect(dryAddAll.errors[0]?.code).toBe('TARGET_CONFLICT');
    expect(await fs.pathExists(path.join(configHome, 'config.json'))).toBe(false);
  });

  it('copy-mode directory containing an internal symlink has matching source and target content hashes (idempotent diff & preview)', async () => {
    const root = await makeTempDir('ais-r6-copy-symlink-hash-');
    const sourceDir = path.join(root, 'src');
    const targetRoot = path.join(root, 'proj');
    const stateDir = path.join(root, 'ais-state');
    await fs.ensureDir(path.join(sourceDir, 'my-skill'));
    await fs.ensureDir(targetRoot);
    const sharedDoc = path.join(root, 'shared-notes.md');
    await fs.writeFile(sharedDoc, 'dereferenced-content-v1', 'utf8');
    await fs.writeFile(path.join(sourceDir, 'my-skill', 'SKILL.md'), '# Skill', 'utf8');
    await fs.symlink(sharedDoc, path.join(sourceDir, 'my-skill', 'notes.md'));

    const prevStateDir = process.env.DOTANY_STATE_DIR;
    process.env.DOTANY_STATE_DIR = stateDir;
    try {
      const manifest = new JsonManifest(path.join(root, 'manifest.json'));
      const manager = dotfile.create({
        name: 'copy-symlink-hash',
        source: new FileSystemSource(sourceDir),
        targetRoot,
        targetDir: '.claude/skills',
        manifest,
      });

      const res = await manager.add('my-skill', { linkMode: 'copy' });
      expect(res.effectiveMode).toBe('copy');
      expect(await fs.readFile(path.join(res.targetPath, 'notes.md'), 'utf8')).toBe('dereferenced-content-v1');

      // Source and dereferenced target must have identical hashes -> diff is empty (no perpetual updates)
      expect(await manager.diff()).toEqual({ toCreate: [], toUpdate: [], toDelete: [] });

      // Editing the symlink referent invalidates freshness -> diff detects toUpdate
      await fs.writeFile(sharedDoc, 'dereferenced-content-v2', 'utf8');
      expect(await manager.diff()).toEqual({ toCreate: [], toUpdate: ['my-skill'], toDelete: [] });
    } finally {
      if (prevStateDir === undefined) delete process.env.DOTANY_STATE_DIR;
      else process.env.DOTANY_STATE_DIR = prevStateDir;
    }
  });

  it('retains managed state when manifest-free unstow() refuses to remove a modified copy so unstow({ force: true }) succeeds later', async () => {
    const root = await makeTempDir('ais-r7-unstow-state-');
    const sourceDir = path.join(root, 'src');
    const targetRoot = path.join(root, 'proj');
    const stateDir = path.join(root, 'ais-state');
    await fs.ensureDir(sourceDir);
    await fs.ensureDir(targetRoot);
    await fs.writeFile(path.join(sourceDir, 'rule.md'), 'original-v1', 'utf8');

    const prevStateDir = process.env.DOTANY_STATE_DIR;
    process.env.DOTANY_STATE_DIR = stateDir;
    try {
      const manager = dotfile.create({
        name: 'stow-retain-state',
        source: new FileSystemSource(sourceDir),
        targetRoot,
        targetDir: '.rules',
        linkMode: 'copy',
      });

      const stowed = await manager.stow();
      expect(stowed).toHaveLength(1);
      const targetPath = stowed[0]!.targetPath;

      // User modifies the stowed copy locally
      await fs.writeFile(targetPath, 'user-edit', 'utf8');

      // unstow() without force preserves the file AND retains managed ownership metadata
      await manager.unstow();
      expect(await fs.readFile(targetPath, 'utf8')).toBe('user-edit');
      const clsAfterUnstow = await manager.classifyTarget(targetPath);
      expect(clsAfterUnstow.kind).toBe('managed-modified');

      // Explicit force unstow() can now remove it cleanly
      await manager.unstow({ force: true });
      expect(await fs.pathExists(targetPath)).toBe(false);
    } finally {
      if (prevStateDir === undefined) delete process.env.DOTANY_STATE_DIR;
      else process.env.DOTANY_STATE_DIR = prevStateDir;
    }
  });

  it('resolves import-only ESM npm plugins relative to their declaring config directory', async () => {
    const root = await makeTempDir('ais-r7-esm-only-plugin-');
    const projectDir = path.join(root, 'proj');
    const pkgDir = path.join(projectDir, 'node_modules', 'ais-test-esm-only-plugin');
    await fs.ensureDir(pkgDir);
    await fs.writeJson(path.join(pkgDir, 'package.json'), {
      name: 'ais-test-esm-only-plugin',
      version: '1.0.0',
      type: 'module',
      exports: {
        '.': {
          import: './entry.mjs',
        },
      },
    });
    await fs.writeFile(
      path.join(pkgDir, 'entry.mjs'),
      "export default { name: 'ais-test-esm-only-plugin', version: '1.0.0' };\n",
      'utf8'
    );
    await fs.writeJson(path.join(projectDir, 'ai-rules-sync.local.json'), {
      version: 1,
      plugins: ['ais-test-esm-only-plugin'],
    });

    pluginRegistry.reset();
    try {
      const records = await loadPlugins({ cwd: projectDir });
      expect(records).toHaveLength(1);
      expect(records[0]?.status).toBe('loaded');
      expect(records[0]?.name).toBe('ais-test-esm-only-plugin');
    } finally {
      pluginRegistry.reset();
    }
  });
  it('install --global --dry-run --json detects source repo URL and rule changes instead of reporting noop', async () => {
    const root = await makeTempDir('ais-r8-global-install-dryrun-');
    const homeDir = path.join(root, 'home');
    const configHome = path.join(homeDir, '.config', 'ai-rules-sync');
    const stateDir = path.join(homeDir, '.ais', 'state');
    const repoA = path.join(root, 'repo-a');
    const repoB = path.join(root, 'repo-b');
    await fs.ensureDir(path.join(repoA, '.claude', 'skills', 'alpha'));
    await fs.ensureDir(path.join(repoA, '.claude', 'skills', 'beta'));
    await fs.ensureDir(path.join(repoB, '.claude', 'skills', 'alpha'));
    await fs.ensureDir(homeDir);
    await fs.writeFile(path.join(repoA, '.claude', 'skills', 'alpha', 'SKILL.md'), '# Alpha v1', 'utf8');
    await fs.writeFile(path.join(repoA, '.claude', 'skills', 'beta', 'SKILL.md'), '# Beta v1', 'utf8');
    // Identical content in repoB so copy-mode identity mismatch is tested independently of content hash
    await fs.writeFile(path.join(repoB, '.claude', 'skills', 'alpha', 'SKILL.md'), '# Alpha v1', 'utf8');
    execFileSync('git', ['init'], { cwd: repoA, stdio: 'ignore' });
    execFileSync('git', ['init'], { cwd: repoB, stdio: 'ignore' });

    const distCli = path.resolve(process.cwd(), 'dist', 'index.js');
    const env = {
      ...process.env,
      HOME: homeDir,
      AIS_CONFIG_HOME: configHome,
      XDG_CONFIG_HOME: path.join(homeDir, '.config'),
      DOTANY_STATE_DIR: stateDir,
    };

    const runCli = (args: string[]) => {
      try {
        return JSON.parse(
          execFileSync(process.execPath, [distCli, ...args], {
            cwd: root,
            env,
            encoding: 'utf8',
          })
        );
      } catch (err: any) {
        throw new Error(`CLI failed (${args.join(' ')}): stdout=${err.stdout} stderr=${err.stderr}`);
      }
    };

    // Register repoA and install alpha globally in copy mode (also exercises symlink-like identity check)
    await fs.ensureDir(configHome);
    await fs.writeJson(path.join(configHome, 'config.json'), {
      repos: {
        'repo-a': { name: 'repo-a', url: repoA, path: repoA },
        'repo-b': { name: 'repo-b', url: repoB, path: repoB },
      },
      defaultRepo: 'repo-a',
    });
    const userConfigPath = path.join(configHome, 'user.json');
    await fs.writeJson(userConfigPath, {
      version: 1,
      claude: {
        skills: {
          alpha: { url: repoA, rule: 'alpha', linkMode: 'copy' },
        },
      },
    });

    const initialInstall = runCli(['install', '--global', '--json']);
    expect(initialInstall.ok).toBe(true);

    // 1. Unchanged config -> dry-run reports noop, changed: false
    const noopPreview = runCli(['install', '--global', '--dry-run', '--json']);
    expect(noopPreview.ok).toBe(true);
    expect(noopPreview.changed).toBe(false);
    expect(noopPreview.noop).toBe(1);
    expect(noopPreview.linked).toBe(0);

    // 2. Change repository URL in user.json (even with identical content) -> must report will-do, changed: true
    await fs.writeJson(userConfigPath, {
      version: 1,
      claude: {
        skills: {
          alpha: { url: repoB, rule: 'alpha', linkMode: 'copy' },
        },
      },
    });
    const repoChangePreview = runCli(['install', '--global', '--dry-run', '--json']);
    expect(repoChangePreview.ok).toBe(true);
    expect(repoChangePreview.changed).toBe(true);
    expect(repoChangePreview.linked).toBe(1);
    expect(repoChangePreview.noop).toBe(0);
    expect(repoChangePreview.actions[0]?.status).toBe('will-do');

    // 3. Change rule name in user.json within repoA -> must report will-do, changed: true
    await fs.writeJson(userConfigPath, {
      version: 1,
      claude: {
        skills: {
          alpha: { url: repoA, rule: 'beta', linkMode: 'copy' },
        },
      },
    });
    const ruleChangePreview = runCli(['install', '--global', '--dry-run', '--json']);
    expect(ruleChangePreview.ok).toBe(true);
    expect(ruleChangePreview.changed).toBe(true);
    expect(ruleChangePreview.linked).toBe(1);
    expect(ruleChangePreview.noop).toBe(0);
    expect(ruleChangePreview.actions[0]?.status).toBe('will-do');

    // 4. Symlink mode: reinstall as symlink from repoA/alpha, then switch rule to beta -> must report will-do
    await fs.writeJson(userConfigPath, {
      version: 1,
      claude: {
        skills: {
          alpha: { url: repoA, rule: 'alpha', linkMode: 'symlink' },
        },
      },
    });
    expect(runCli(['install', '--global', '--json']).ok).toBe(true);
    expect(runCli(['install', '--global', '--dry-run', '--json']).changed).toBe(false);

    await fs.writeJson(userConfigPath, {
      version: 1,
      claude: {
        skills: {
          alpha: { url: repoA, rule: 'beta', linkMode: 'symlink' },
        },
      },
    });
    const symlinkRuleChange = runCli(['install', '--global', '--dry-run', '--json']);
    expect(symlinkRuleChange.ok).toBe(true);
    expect(symlinkRuleChange.changed).toBe(true);
    expect(symlinkRuleChange.linked).toBe(1);
    expect(symlinkRuleChange.noop).toBe(0);
  });
  it('remove --dry-run --json (direct and broadcast) propagates modified-copy conflicts with exit code 3', async () => {
    const root = await makeTempDir('ais-r9-remove-dryrun-conflict-');
    const homeDir = path.join(root, 'home');
    const configHome = path.join(homeDir, '.config', 'ai-rules-sync');
    const stateDir = path.join(homeDir, '.ais', 'state');
    const repoDir = path.join(root, 'repo');
    const projectDir = path.join(root, 'project');
    await fs.ensureDir(path.join(repoDir, '.claude', 'rules'));
    await fs.ensureDir(projectDir);
    await fs.ensureDir(configHome);
    await fs.writeFile(path.join(repoDir, '.claude', 'rules', 'foo.md'), '# Original', 'utf8');
    execFileSync('git', ['init'], { cwd: repoDir, stdio: 'ignore' });
    await fs.writeJson(path.join(configHome, 'config.json'), {
      repos: { r: { name: 'r', url: repoDir, path: repoDir } },
      currentRepo: 'r',
    });

    const distCli = path.resolve(process.cwd(), 'dist', 'index.js');
    const env = {
      ...process.env,
      HOME: homeDir,
      AIS_CONFIG_HOME: configHome,
      XDG_CONFIG_HOME: path.join(homeDir, '.config'),
      DOTANY_STATE_DIR: stateDir,
    };

    // Install as copy, then locally edit the managed copy
    execFileSync(
      process.execPath,
      [distCli, 'claude', 'rules', 'add', 'foo', '--link-mode', 'copy', '--json'],
      { cwd: projectDir, env, encoding: 'utf8' }
    );
    await fs.writeFile(path.join(projectDir, '.claude', 'rules', 'foo.md'), '# Local user edit', 'utf8');

    // Direct remove --dry-run --json must exit 3 with TARGET_CONFLICT
    let directExit = 0;
    let directStdout = '';
    try {
      execFileSync(
        process.execPath,
        [distCli, 'claude', 'rules', 'remove', 'foo', '--dry-run', '--json'],
        { cwd: projectDir, env, encoding: 'utf8' }
      );
    } catch (err: any) {
      directExit = err.status;
      directStdout = String(err.stdout ?? '');
    }
    expect(directExit).toBe(ExitCode.CONFLICT);
    const directPayload = JSON.parse(directStdout);
    expect(directPayload.ok).toBe(false);
    expect(directPayload.exitCode).toBe(ExitCode.CONFLICT);
    expect(directPayload.errors[0]?.code).toBe('TARGET_CONFLICT');

    // Broadcast remove --dry-run --json must also exit 3 with TARGET_CONFLICT and removed: 0
    let broadcastExit = 0;
    let broadcastStdout = '';
    try {
      execFileSync(
        process.execPath,
        [distCli, 'rules', 'remove', 'foo', '--tools', 'claude', '--dry-run', '--json'],
        { cwd: projectDir, env, encoding: 'utf8' }
      );
    } catch (err: any) {
      broadcastExit = err.status;
      broadcastStdout = String(err.stdout ?? '');
    }
    expect(broadcastExit).toBe(ExitCode.CONFLICT);
    const broadcastPayload = JSON.parse(broadcastStdout);
    expect(broadcastPayload.ok).toBe(false);
    expect(broadcastPayload.exitCode).toBe(ExitCode.CONFLICT);
    expect(broadcastPayload.removed).toBe(0);
    expect(broadcastPayload.changed).toBe(false);
    expect(broadcastPayload.errors[0]?.code).toBe('TARGET_CONFLICT');
  });

  it('broadcast add --dry-run --json checks installed target before skipping configured entries', async () => {
    const root = await makeTempDir('ais-r9-broadcast-add-dryrun-');
    const homeDir = path.join(root, 'home');
    const configHome = path.join(homeDir, '.config', 'ai-rules-sync');
    const stateDir = path.join(homeDir, '.ais', 'state');
    const repoA = path.join(root, 'repo-a');
    const repoB = path.join(root, 'repo-b');
    const projectDir = path.join(root, 'project');
    await fs.ensureDir(path.join(repoA, '.claude', 'skills', 'foo'));
    await fs.ensureDir(path.join(repoB, '.claude', 'skills', 'foo'));
    await fs.ensureDir(projectDir);
    await fs.ensureDir(configHome);
    await fs.writeFile(path.join(repoA, '.claude', 'skills', 'foo', 'SKILL.md'), '# Foo A', 'utf8');
    await fs.writeFile(path.join(repoB, '.claude', 'skills', 'foo', 'SKILL.md'), '# Foo B', 'utf8');
    execFileSync('git', ['init'], { cwd: repoA, stdio: 'ignore' });
    execFileSync('git', ['init'], { cwd: repoB, stdio: 'ignore' });
    await fs.writeJson(path.join(configHome, 'config.json'), {
      repos: {
        a: { name: 'a', url: repoA, path: repoA },
        b: { name: 'b', url: repoB, path: repoB },
      },
      currentRepo: 'a',
    });

    const distCli = path.resolve(process.cwd(), 'dist', 'index.js');
    const env = {
      ...process.env,
      HOME: homeDir,
      AIS_CONFIG_HOME: configHome,
      XDG_CONFIG_HOME: path.join(homeDir, '.config'),
      DOTANY_STATE_DIR: stateDir,
    };

    const runCli = (args: string[]) =>
      JSON.parse(
        execFileSync(process.execPath, [distCli, ...args], {
          cwd: projectDir,
          env,
          encoding: 'utf8',
        })
      );

    // Install foo from repoA as symlink
    expect(runCli(['skills', 'add', 'foo', '--tools', 'claude', '--json']).ok).toBe(true);

    // 1. Target exists and satisfies request -> skip: already-configured, changed: false
    const satisfied = runCli(['skills', 'add', 'foo', '--tools', 'claude', '--dry-run', '--json']);
    expect(satisfied.changed).toBe(false);
    expect(satisfied.results[0]?.action).toBe('skip: already-configured');

    // 2. Request link-mode switch to copy -> will-add, changed: true
    const modeSwitch = runCli(['skills', 'add', 'foo', '--tools', 'claude', '--link-mode', 'copy', '--dry-run', '--json']);
    expect(modeSwitch.changed).toBe(true);
    expect(modeSwitch.results[0]?.action).toBe('will-add');

    // 3. Request source switch to repoB -> will-add, changed: true
    const sourceSwitch = runCli(['--target', repoB, 'skills', 'add', 'foo', '--tools', 'claude', '--dry-run', '--json']);
    expect(sourceSwitch.changed).toBe(true);
    expect(sourceSwitch.results[0]?.action).toBe('will-add');

    // 4. Delete installed symlink while config entry remains -> will-add, changed: true
    await fs.remove(path.join(projectDir, '.claude', 'skills', 'foo'));
    const missingTarget = runCli(['skills', 'add', 'foo', '--tools', 'claude', '--dry-run', '--json']);
    expect(missingTarget.changed).toBe(true);
    expect(missingTarget.results[0]?.action).toBe('will-add');
  });
  it('add-all --force --dry-run --json classifies clean managed copies as will-do (not conflict) and modified copies as conflict', async () => {
    const root = await makeTempDir('ais-r10-add-all-managed-copy-');
    const homeDir = path.join(root, 'home');
    const configHome = path.join(homeDir, '.config', 'ai-rules-sync');
    const stateDir = path.join(homeDir, '.ais', 'state');
    const repoDir = path.join(root, 'repo');
    const projectDir = path.join(root, 'project');
    await fs.ensureDir(path.join(repoDir, '.claude', 'skills', 'foo'));
    await fs.ensureDir(projectDir);
    await fs.ensureDir(configHome);
    await fs.writeFile(path.join(repoDir, '.claude', 'skills', 'foo', 'SKILL.md'), '# Foo v1', 'utf8');
    execFileSync('git', ['init'], { cwd: repoDir, stdio: 'ignore' });
    await fs.writeJson(path.join(configHome, 'config.json'), {
      repos: { r: { name: 'r', url: repoDir, path: repoDir } },
      currentRepo: 'r',
    });

    const distCli = path.resolve(process.cwd(), 'dist', 'index.js');
    const env = {
      ...process.env,
      HOME: homeDir,
      AIS_CONFIG_HOME: configHome,
      XDG_CONFIG_HOME: path.join(homeDir, '.config'),
      DOTANY_STATE_DIR: stateDir,
    };

    // Install foo in copy mode
    execFileSync(
      process.execPath,
      [distCli, 'claude', 'skills', 'add', 'foo', '--link-mode', 'copy', '--json'],
      { cwd: projectDir, env, encoding: 'utf8' }
    );

    // 1. Clean managed copy: add-all --adapters claude-skills --force --dry-run --json must succeed (exit 0, will-do)
    const cleanPreview = JSON.parse(
      execFileSync(
        process.execPath,
        [distCli, 'add-all', '--adapters', 'claude-skills', '--force', '--dry-run', '--json'],
        { cwd: projectDir, env, encoding: 'utf8' }
      )
    );
    expect(cleanPreview.ok).toBe(true);
    expect(cleanPreview.exitCode).toBe(ExitCode.SUCCESS);
    expect(cleanPreview.conflicts).toHaveLength(0);
    expect(cleanPreview.installed).toBe(1);

    // 2. Locally modified managed copy: add-all --adapters claude-skills --force --dry-run --json must exit 3 with conflict
    await fs.writeFile(path.join(projectDir, '.claude', 'skills', 'foo', 'SKILL.md'), '# Local edit', 'utf8');
    let modExit = 0;
    let modStdout = '';
    try {
      execFileSync(
        process.execPath,
        [distCli, 'add-all', '--adapters', 'claude-skills', '--force', '--dry-run', '--json'],
        { cwd: projectDir, env, encoding: 'utf8' }
      );
    } catch (err: any) {
      modExit = err.status;
      modStdout = String(err.stdout ?? '');
    }
    expect(modExit).toBe(ExitCode.CONFLICT);
    const modPreview = JSON.parse(modStdout);
    expect(modPreview.ok).toBe(false);
    expect(modPreview.exitCode).toBe(ExitCode.CONFLICT);
    expect(modPreview.conflicts).toHaveLength(1);
  });
  it('install --json and <tool> install --json fail with non-zero exit code and INSTALL_ERROR when apply() skips an entry after an error', async () => {
    const root = await makeTempDir('ais-r11-install-apply-error-');
    const homeDir = path.join(root, 'home');
    const configHome = path.join(homeDir, '.config', 'ai-rules-sync');
    const stateDir = path.join(homeDir, '.ais', 'state');
    const repoDir = path.join(root, 'repo');
    const projectDir = path.join(root, 'project');
    await fs.ensureDir(path.join(repoDir, '.claude', 'skills', 'dir-skill'));
    await fs.ensureDir(projectDir);
    await fs.ensureDir(configHome);
    await fs.writeFile(path.join(repoDir, '.claude', 'skills', 'dir-skill', 'SKILL.md'), '# Skill', 'utf8');
    execFileSync('git', ['init'], { cwd: repoDir, stdio: 'ignore' });
    await fs.writeJson(path.join(configHome, 'config.json'), {
      repos: { r: { name: 'r', url: repoDir, path: repoDir } },
      currentRepo: 'r',
    });
    // Configure a directory-shaped skill with hardlink mode (hardlinks cannot target directories -> apply() catches & skips)
    await fs.writeJson(path.join(projectDir, 'ai-rules-sync.json'), {
      version: 1,
      claude: {
        skills: {
          'dir-skill': { url: repoDir, linkMode: 'hardlink' },
        },
      },
    });

    const distCli = path.resolve(process.cwd(), 'dist', 'index.js');
    const env = {
      ...process.env,
      HOME: homeDir,
      AIS_CONFIG_HOME: configHome,
      XDG_CONFIG_HOME: path.join(homeDir, '.config'),
      DOTANY_STATE_DIR: stateDir,
    };

    // 1. Top-level ais install --link-mode hardlink --json
    let topExit = 0;
    let topStdout = '';
    try {
      execFileSync(
        process.execPath,
        [distCli, 'install', '--link-mode', 'hardlink', '--json'],
        { cwd: projectDir, env, encoding: 'utf8' }
      );
    } catch (err: any) {
      topExit = err.status;
      topStdout = String(err.stdout ?? '');
    }
    expect(topExit).toBe(ExitCode.GENERAL_ERROR);
    const topPayload = JSON.parse(topStdout);
    expect(topPayload.ok).toBe(false);
    expect(topPayload.exitCode).toBe(ExitCode.GENERAL_ERROR);
    expect(topPayload.skipped).toHaveLength(1);
    expect(topPayload.errors).toHaveLength(1);
    expect(topPayload.errors[0]?.code).toBe('INSTALL_ERROR');

    // 2. Tool-scoped ais claude install --json (finalizeInstallReport path)
    let toolExit = 0;
    let toolStdout = '';
    try {
      execFileSync(
        process.execPath,
        [distCli, 'claude', 'install', '--json'],
        { cwd: projectDir, env, encoding: 'utf8' }
      );
    } catch (err: any) {
      toolExit = err.status;
      toolStdout = String(err.stdout ?? '');
    }
    expect(toolExit).toBe(ExitCode.GENERAL_ERROR);
    const toolPayload = JSON.parse(toolStdout);
    expect(toolPayload.ok).toBe(false);
    expect(toolPayload.exitCode).toBe(ExitCode.GENERAL_ERROR);
    expect(toolPayload.errors).toHaveLength(1);
    expect(toolPayload.errors[0]?.code).toBe('INSTALL_ERROR');
  });
  it('runDoctor does not run git pull on directory-mode repositories with upstream commits', async () => {
    const root = await makeTempDir('ais-r12-doctor-no-pull-');
    const remoteBare = path.join(root, 'remote.git');
    const seedDir = path.join(root, 'seed');
    const localClone = path.join(root, 'local-clone');
    const projectDir = path.join(root, 'project');

    const gitEnv = {
      ...process.env,
      GIT_AUTHOR_NAME: 'Test',
      GIT_AUTHOR_EMAIL: 'test@example.com',
      GIT_COMMITTER_NAME: 'Test',
      GIT_COMMITTER_EMAIL: 'test@example.com',
    };
    const git = (args: string[], cwd: string) =>
      execFileSync('git', args, { cwd, env: gitEnv, encoding: 'utf8' }).trim();

    await fs.ensureDir(remoteBare);
    await fs.ensureDir(projectDir);
    git(['init', '--bare'], remoteBare);
    git(['clone', remoteBare, seedDir], root);
    await fs.ensureDir(path.join(seedDir, '.claude', 'skills', 'alpha'));
    await fs.writeFile(path.join(seedDir, '.claude', 'skills', 'alpha', 'SKILL.md'), '# v1', 'utf8');
    git(['add', '.'], seedDir);
    git(['commit', '-m', 'v1'], seedDir);
    git(['push', 'origin', 'HEAD'], seedDir);

    // Local clone at v1
    git(['clone', remoteBare, localClone], root);
    const v1Sha = git(['rev-parse', 'HEAD'], localClone);

    // Advance upstream to v2
    await fs.writeFile(path.join(seedDir, '.claude', 'skills', 'alpha', 'SKILL.md'), '# v2', 'utf8');
    git(['add', '.'], seedDir);
    git(['commit', '-m', 'v2'], seedDir);
    git(['push', 'origin', 'HEAD'], seedDir);

    // Configure project with symlink to localClone's alpha skill
    const adapter = adapterRegistry.get('claude', 'skills')!;
    await fs.writeJson(path.join(projectDir, 'ai-rules-sync.json'), {
      version: 1,
      claude: { skills: { alpha: remoteBare } },
    });
    await fs.ensureDir(path.join(projectDir, '.claude', 'skills'));
    await fs.symlink(
      path.join(localClone, '.claude', 'skills', 'alpha'),
      path.join(projectDir, '.claude', 'skills', 'alpha')
    );

    const report = await runDoctor(
      [adapter],
      projectDir,
      { r: { name: 'r', url: remoteBare, path: localClone } },
      { user: false }
    );
    expect(report.counts.ok).toBe(1);
    // Crucial: localClone MUST still be at v1Sha (no git pull executed by doctor!)
    expect(git(['rev-parse', 'HEAD'], localClone)).toBe(v1Sha);
    expect(await fs.readFile(path.join(localClone, '.claude', 'skills', 'alpha', 'SKILL.md'), 'utf8')).toBe('# v1');
  });
  it('global --json before broadcast add-all and broadcast remove emits pure JSON on stdout without banner pollution', async () => {
    const root = await makeTempDir('ais-r12-global-json-broadcast-');
    const homeDir = path.join(root, 'home');
    const configHome = path.join(homeDir, '.config', 'ai-rules-sync');
    const stateDir = path.join(homeDir, '.ais', 'state');
    const repoDir = path.join(root, 'repo');
    const projectDir = path.join(root, 'project');
    await fs.ensureDir(path.join(repoDir, '.claude', 'skills', 'alpha'));
    await fs.ensureDir(projectDir);
    await fs.ensureDir(configHome);
    await fs.writeFile(path.join(repoDir, '.claude', 'skills', 'alpha', 'SKILL.md'), '# Alpha', 'utf8');
    execFileSync('git', ['init'], { cwd: repoDir, stdio: 'ignore' });
    await fs.writeJson(path.join(configHome, 'config.json'), {
      repos: { r: { name: 'r', url: repoDir, path: repoDir } },
      currentRepo: 'r',
    });

    const distCli = path.resolve(process.cwd(), 'dist', 'index.js');
    const env = {
      ...process.env,
      HOME: homeDir,
      AIS_CONFIG_HOME: configHome,
      XDG_CONFIG_HOME: path.join(homeDir, '.config'),
      DOTANY_STATE_DIR: stateDir,
    };

    // Global --json before broadcast add-all --dry-run
    const addAllStdout = execFileSync(
      process.execPath,
      [distCli, '--json', 'skills', 'add-all', '--tools', 'claude', '--dry-run'],
      { cwd: projectDir, env, encoding: 'utf8' }
    );
    const addAllPayload = JSON.parse(addAllStdout);
    expect(addAllPayload.ok).toBe(true);
    expect(addAllPayload.command).toBe('skills.add-all');
    expect(addAllPayload.dryRun).toBe(true);
    expect(addAllPayload.installed).toBe(1);

    // Global --json before broadcast remove --dry-run
    const removeStdout = execFileSync(
      process.execPath,
      [distCli, '--json', 'skills', 'remove', 'alpha', '--tools', 'claude', '--dry-run'],
      { cwd: projectDir, env, encoding: 'utf8' }
    );
    const removePayload = JSON.parse(removeStdout);
    expect(removePayload.ok).toBe(true);
    expect(removePayload.command).toBe('skills.remove');
    expect(removePayload.dryRun).toBe(true);
  });
});
