import os from 'os';
import path from 'path';
import fs from 'fs-extra';
import { execa } from 'execa';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { adapterRegistry } from '../src/adapters/index.js';
import { BROADCAST_GROUPS } from '../src/adapters/cli-groups.js';
import { ExitCode } from '../src/cli/errors.js';

const ROOT_DIR = path.resolve(__dirname, '..');
const CLI_BIN = path.join(ROOT_DIR, 'dist', 'index.js');

interface CliRunResult {
  exitCode: number;
  stdout: string;
  stderr: string;
  json?: any;
}

async function runCli(
  args: string[],
  options: { cwd: string; configHome: string; env?: Record<string, string> }
): Promise<CliRunResult> {
  const res = await execa('node', [CLI_BIN, ...args], {
    cwd: options.cwd,
    reject: false,
    stdin: 'ignore',
    env: {
      ...process.env,
      AIS_CONFIG_HOME: options.configHome,
      NO_COLOR: '1',
      ...(options.env ?? {}),
    },
  });

  let parsed: any;
  if (args.includes('--json') || args[0] === 'schema') {
    parsed = JSON.parse(res.stdout);
  }

  return {
    exitCode: res.exitCode ?? -1,
    stdout: res.stdout,
    stderr: res.stderr,
    json: parsed,
  };
}

async function snapshotDir(dir: string): Promise<string[]> {
  if (!await fs.pathExists(dir)) return [];
  const out: string[] = [];
  async function walk(current: string, rel: string) {
    const entries = (await fs.readdir(current)).sort();
    for (const entry of entries) {
      if (entry === '.git') continue;
      const full = path.join(current, entry);
      const r = rel ? path.join(rel, entry) : entry;
      const st = await fs.lstat(full);
      if (st.isSymbolicLink()) {
        out.push(`L:${r}->${await fs.readlink(full)}`);
      } else if (st.isDirectory()) {
        out.push(`D:${r}`);
        await walk(full, r);
      } else {
        out.push(`F:${r}:${await fs.readFile(full, 'utf8')}`);
      }
    }
  }
  await walk(dir, '');
  return out;
}

describe('AI-Agent 1.0 CLI contract', () => {
  let tmpRoot: string;
  let configHome: string;
  let repoDir: string;
  let projectDir: string;

  beforeEach(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'ais-agent-contract-'));
    configHome = path.join(tmpRoot, 'config');
    repoDir = path.join(tmpRoot, 'rules-repo');
    projectDir = path.join(tmpRoot, 'project');

    await fs.ensureDir(configHome);
    await fs.ensureDir(path.join(repoDir, '.cursor', 'rules'));
    await fs.ensureDir(path.join(repoDir, '.claude', 'skills', 'code-review'));
    await fs.ensureDir(path.join(repoDir, '.cursor', 'skills', 'code-review'));
    await fs.writeFile(path.join(repoDir, '.cursor', 'rules', 'react.mdc'), '# React rule\n');
    await fs.writeFile(path.join(repoDir, '.claude', 'skills', 'code-review', 'SKILL.md'), '# Review\n');
    await fs.writeFile(path.join(repoDir, '.cursor', 'skills', 'code-review', 'SKILL.md'), '# Review\n');
    await fs.ensureDir(projectDir);
  });

  afterEach(async () => {
    await fs.remove(tmpRoot);
  });

  describe('Strict A-Z sorting', () => {
    it('keeps adapterRegistry.all() strictly sorted A-Z by tool and subtype', () => {
      const all = adapterRegistry.all();
      const sorted = [...all].sort(
        (a, b) => a.tool.localeCompare(b.tool) || a.subtype.localeCompare(b.subtype)
      );
      expect(all.map(a => a.name)).toEqual(sorted.map(a => a.name));
    });

    it('keeps subtypes within every tool strictly sorted A-Z', () => {
      const tools = new Set(adapterRegistry.all().map(a => a.tool));
      for (const tool of tools) {
        const subtypes = adapterRegistry.getForTool(tool).map(a => a.subtype);
        expect(subtypes).toEqual([...subtypes].sort((a, b) => a.localeCompare(b)));
      }
    });

    it('keeps BROADCAST_GROUPS keys strictly sorted A-Z', () => {
      const keys = Object.keys(BROADCAST_GROUPS);
      expect(keys).toEqual([...keys].sort((a, b) => a.localeCompare(b)));
    });

    it('keeps spec/tools.json strictly sorted A-Z', () => {
      const specPath = path.join(ROOT_DIR, 'spec/tools.json');
      const spec = JSON.parse(fs.readFileSync(specPath, 'utf8')) as {
        tools: Array<{ tool: string; adapters: Array<{ subtype: string }> }>;
      };
      const toolIds = spec.tools.map((t) => t.tool);
      const sortedToolIds = [...toolIds].sort((a, b) => a.localeCompare(b));
      expect(toolIds).toEqual(sortedToolIds);
      for (const t of spec.tools) {
        const subs = t.adapters.map((a) => a.subtype);
        expect(subs).toEqual([...subs].sort((a, b) => a.localeCompare(b)));
      }
    });
  });

  describe('Self-describing schema & skill', () => {
    it('ais schema outputs valid JSON with sorted tools, broadcast groups, and exit codes', async () => {
      const res = await runCli(['schema'], { cwd: projectDir, configHome });
      expect(res.exitCode).toBe(ExitCode.SUCCESS);
      expect(res.json.ok).toBe(true);
      expect(res.json.schemaVersion).toBe(1);
      expect(res.json.exitCodes.map((e: any) => e.code)).toEqual([0, 1, 2, 3, 4]);

      const toolNames = res.json.tools.map((t: any) => t.cliName);
      expect(toolNames).toEqual([...toolNames].sort((a: string, b: string) => a.localeCompare(b)));
      for (const t of res.json.tools) {
        expect(t.subtypes).toEqual([...t.subtypes].sort((a: string, b: string) => a.localeCompare(b)));
      }

      const bgKeys = Object.keys(res.json.broadcastGroups);
      expect(bgKeys).toEqual([...bgKeys].sort((a, b) => a.localeCompare(b)));
    });

    it('ais --help --json acts as an alias for ais schema', async () => {
      const res = await runCli(['--help', '--json'], { cwd: projectDir, configHome });
      expect(res.exitCode).toBe(ExitCode.SUCCESS);
      expect(res.json.ok).toBe(true);
      expect(Array.isArray(res.json.commands)).toBe(true);
      expect(Array.isArray(res.json.tools)).toBe(true);
    });

    it('ais schema <command> and ais schema config project return valid schemas', async () => {
      const cmdRes = await runCli(['schema', 'skills', 'add'], { cwd: projectDir, configHome });
      expect(cmdRes.exitCode).toBe(ExitCode.SUCCESS);
      expect(cmdRes.json.command.name).toBe('add');
      expect(cmdRes.json.command.supportsJson).toBe(true);
      expect(cmdRes.json.command.supportsDryRun).toBe(true);

      const cfgRes = await runCli(['schema', 'config', 'project'], { cwd: projectDir, configHome });
      expect(cfgRes.exitCode).toBe(ExitCode.SUCCESS);
      expect(cfgRes.json.kind).toBe('project');
      expect(cfgRes.json.schema.$schema).toContain('2020-12');
    });

    it('ais skill outputs bundled SKILL.md and supports idempotent --install and --dry-run', async () => {
      const showRes = await runCli(['skill', '--json'], { cwd: projectDir, configHome });
      expect(showRes.exitCode).toBe(ExitCode.SUCCESS);
      expect(showRes.json.ok).toBe(true);
      expect(showRes.json.content).toContain('name: ais');

      const skillTargetDir = path.join(projectDir, '.claude', 'skills', 'ais');
      const before = await snapshotDir(projectDir);

      const dryRes = await runCli(['skill', '--install', skillTargetDir, '--dry-run', '--json'], {
        cwd: projectDir,
        configHome,
      });
      expect(dryRes.exitCode).toBe(ExitCode.SUCCESS);
      expect(dryRes.json.dryRun).toBe(true);
      expect(dryRes.json.changed).toBe(true);
      expect(await snapshotDir(projectDir)).toEqual(before);

      const installRes = await runCli(['skill', '--install', skillTargetDir, '--json'], {
        cwd: projectDir,
        configHome,
      });
      expect(installRes.exitCode).toBe(ExitCode.SUCCESS);
      expect(installRes.json.changed).toBe(true);
      expect(await fs.pathExists(path.join(skillTargetDir, 'SKILL.md'))).toBe(true);

      // Re-running is an idempotent no-op
      const rerunRes = await runCli(['skill', '--install', skillTargetDir, '--json'], {
        cwd: projectDir,
        configHome,
      });
      expect(rerunRes.exitCode).toBe(ExitCode.SUCCESS);
      expect(rerunRes.json.changed).toBe(false);
    });
  });

  describe('Non-interactive & TTY safety + version passthrough', () => {
    it('fails fast with exit code 2 (NEEDS_INPUT) on add-all -i in non-TTY mode', async () => {
      await runCli(['use', repoDir, '--json'], { cwd: projectDir, configHome });

      const res = await runCli(['add-all', '-i', '--json'], { cwd: projectDir, configHome });
      expect(res.exitCode).toBe(ExitCode.INVALID_USAGE);
      expect(res.json.ok).toBe(false);
      expect(res.json.errors[0].code).toBe('NEEDS_INPUT');
    });

    it('returns exit code 2 and valid JSON on invalid usage / unknown option', async () => {
      const res = await runCli(['--unknown-flag-xyz', '--json'], { cwd: projectDir, configHome });
      expect(res.exitCode).toBe(ExitCode.INVALID_USAGE);
      expect(res.json.ok).toBe(false);
      expect(res.json.errors[0].code).toBe('INVALID_USAGE');
    });

    it('does not intercept -v / --version when passed to ais git subcommand', async () => {
      await execa('git', ['init'], { cwd: repoDir });
      await execa('git', ['config', 'user.email', 'test@example.com'], { cwd: repoDir });
      await execa('git', ['config', 'user.name', 'Test'], { cwd: repoDir });
      await execa('git', ['add', '.'], { cwd: repoDir });
      await execa('git', ['commit', '-m', 'init'], { cwd: repoDir });

      await runCli(['use', repoDir, '--json'], { cwd: projectDir, configHome });

      // Top-level -v prints ais version
      const vRes = await runCli(['-v', '--json'], { cwd: projectDir, configHome });
      expect(vRes.exitCode).toBe(ExitCode.SUCCESS);
      expect(vRes.json.version).toBeTruthy();

      // ais git --version passes through to git (prints "git version ...", NOT "ai-rules-sync ...")
      const gitVer = await runCli(['git', '--version'], { cwd: projectDir, configHome });
      expect(gitVer.exitCode).toBe(ExitCode.SUCCESS);
      expect(gitVer.stdout).toMatch(/git version/i);
      expect(gitVer.stdout).not.toContain('ai-rules-sync');

      // ais git status -v passes through to git without printing ais version
      const gitStatusV = await runCli(['git', 'status', '-v'], { cwd: projectDir, configHome });
      expect(gitStatusV.exitCode).toBe(ExitCode.SUCCESS);
      expect(gitStatusV.stdout).not.toContain('powered by linkany');
    });
  });

  describe('Idempotency, --dry-run invariance, and semantic conflict exit code 3', () => {
    it('init supports --dry-run invariance, idempotent re-run, and exit code 3 on conflict', async () => {
      const target = path.join(tmpRoot, 'new-rules-repo');

      const dryRes = await runCli(['init', target, '--only', 'cursor', '--dry-run', '--json'], {
        cwd: tmpRoot,
        configHome,
      });
      expect(dryRes.exitCode).toBe(ExitCode.SUCCESS);
      expect(dryRes.json.dryRun).toBe(true);
      expect(dryRes.json.changed).toBe(true);
      expect(await fs.pathExists(target)).toBe(false);

      const firstRes = await runCli(['init', target, '--only', 'cursor', '--json'], {
        cwd: tmpRoot,
        configHome,
      });
      expect(firstRes.exitCode).toBe(ExitCode.SUCCESS);
      expect(firstRes.json.changed).toBe(true);

      // Re-run with identical args -> idempotent no-op
      const secondRes = await runCli(['init', target, '--only', 'cursor', '--json'], {
        cwd: tmpRoot,
        configHome,
      });
      expect(secondRes.exitCode).toBe(ExitCode.SUCCESS);
      expect(secondRes.json.changed).toBe(false);

      // Re-run with different tools without --force -> exit 3 (INIT_CONFLICT)
      const conflictRes = await runCli(['init', target, '--only', 'claude', '--json'], {
        cwd: tmpRoot,
        configHome,
      });
      expect(conflictRes.exitCode).toBe(ExitCode.CONFLICT);
      expect(conflictRes.json.ok).toBe(false);
      expect(conflictRes.json.errors[0].code).toBe('INIT_CONFLICT');
    });

    it('single-tool add/remove/install support --dry-run invariance, --json, and exit code 3 on real-file conflict', async () => {
      // use --dry-run does not mutate config
      const useDry = await runCli(['use', repoDir, '--dry-run', '--json'], { cwd: projectDir, configHome });
      expect(useDry.exitCode).toBe(ExitCode.SUCCESS);
      expect(useDry.json.dryRun).toBe(true);
      expect(await fs.pathExists(path.join(configHome, 'config.json'))).toBe(false);

      // real use
      const useRes = await runCli(['use', repoDir, '--json'], { cwd: projectDir, configHome });
      expect(useRes.exitCode).toBe(ExitCode.SUCCESS);
      expect(useRes.json.changed).toBe(true);

      // add --dry-run leaves projectDir untouched
      const snapBefore = await snapshotDir(projectDir);
      const addDry = await runCli(['cursor', 'rules', 'add', 'react', '--dry-run', '--json'], {
        cwd: projectDir,
        configHome,
      });
      expect(addDry.exitCode).toBe(ExitCode.SUCCESS);
      expect(addDry.json.dryRun).toBe(true);
      expect(addDry.json.actions[0].status).toBe('will-do');
      expect(await snapshotDir(projectDir)).toEqual(snapBefore);

      // real add --json
      const addRes = await runCli(['cursor', 'rules', 'add', 'react', '--json'], {
        cwd: projectDir,
        configHome,
      });
      expect(addRes.exitCode).toBe(ExitCode.SUCCESS);
      expect(addRes.json.ok).toBe(true);
      expect(addRes.json.linked).toBe(true);

      // doctor --json -> healthy exit 0
      const docOk = await runCli(['doctor', '--json'], { cwd: projectDir, configHome });
      expect(docOk.exitCode).toBe(ExitCode.SUCCESS);
      expect(docOk.json.ok).toBe(true);

      // Replace symlink with a real file -> conflict!
      const rulePath = path.join(projectDir, '.cursor', 'rules', 'react.mdc');
      await fs.unlink(rulePath);
      await fs.writeFile(rulePath, 'manual local rule\n');

      // doctor --json -> exit 3 (CONFLICT)
      const docConflict = await runCli(['doctor', '--json'], { cwd: projectDir, configHome });
      expect(docConflict.exitCode).toBe(ExitCode.CONFLICT);
      expect(docConflict.json.ok).toBe(false);
      expect(docConflict.json.errors[0].code).toBe('TARGET_CONFLICT');

      // install --dry-run --json -> exit 3 (CONFLICT), never swallows errors
      const instDry = await runCli(['install', '--dry-run', '--json'], { cwd: projectDir, configHome });
      expect(instDry.exitCode).toBe(ExitCode.CONFLICT);
      expect(instDry.json.ok).toBe(false);
      expect(instDry.json.conflicts.length).toBe(1);
      expect(instDry.json.errors[0].code).toBe('TARGET_CONFLICT');

      // install --json -> exit 3 (CONFLICT)
      const instRes = await runCli(['install', '--json'], { cwd: projectDir, configHome });
      expect(instRes.exitCode).toBe(ExitCode.CONFLICT);
      expect(instRes.json.ok).toBe(false);
      expect(instRes.json.conflicts.length).toBe(1);

      // single-tool add on conflict -> exit 3
      const addConflict = await runCli(['cursor', 'rules', 'add', 'react', '--json'], {
        cwd: projectDir,
        configHome,
      });
      expect(addConflict.exitCode).toBe(ExitCode.CONFLICT);
      expect(addConflict.json.errors[0].code).toBe('TARGET_CONFLICT');
    }, 30_000);
  });
});
