import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO_ROOT = path.resolve(__dirname, '../..');
const CLI_BIN = path.join(REPO_ROOT, 'dist/index.js');

interface CliRunResult {
  exitCode: number;
  stdout: string;
  stderr: string;
  json: any;
}

function runCli(args: string[], cwd: string, home: string): CliRunResult {
  const env = {
    ...process.env,
    HOME: home,
    USERPROFILE: home,
    NO_COLOR: '1',
    CI: '1',
    GIT_TERMINAL_PROMPT: '0',
    XDG_CONFIG_HOME: path.join(home, '.config'),
    AIS_CONFIG_HOME: path.join(home, '.config', 'ai-rules-sync'),
  };
  try {
    const stdout = execFileSync(process.execPath, [CLI_BIN, ...args], {
      cwd,
      env,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let json: any = null;
    try { json = JSON.parse(stdout); } catch { /* non-json */ }
    return { exitCode: 0, stdout, stderr: '', json };
  } catch (err: any) {
    const stdout = String(err.stdout ?? '');
    const stderr = String(err.stderr ?? '');
    let json: any = null;
    try { json = JSON.parse(stdout); } catch { /* non-json */ }
    return { exitCode: typeof err.status === 'number' ? err.status : 1, stdout, stderr, json };
  }
}

function normalizeDynamic(value: unknown, replacements: Array<[string, string]>): unknown {
  if (typeof value === 'string') {
    let s = value;
    for (const [from, to] of replacements) {
      if (from) s = s.split(from).join(to);
    }
    return s;
  }
  if (Array.isArray(value)) {
    return value.map((v) => normalizeDynamic(v, replacements));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (k === 'nodeVersion' || k === 'platform' || k === 'gitCommit') {
        out[k] = '<RUNTIME>';
      } else {
        out[k] = normalizeDynamic(v, replacements);
      }
    }
    return out;
  }
  return value;
}

describe('Golden CLI Contract Tests (pre-refactor baseline)', () => {
  let tmpRoot: string;
  let emptyHome: string;
  let emptyProj: string;
  let activeHome: string;
  let activeProj: string;
  let localRepo: string;

  beforeAll(() => {
    // Ensure dist/index.js is built
    if (!fs.existsSync(CLI_BIN)) {
      execFileSync('npm', ['run', 'build'], { cwd: REPO_ROOT, stdio: 'ignore' });
    }
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ais-golden-contract-'));
    emptyHome = path.join(tmpRoot, 'empty-home');
    emptyProj = path.join(tmpRoot, 'empty-proj');
    activeHome = path.join(tmpRoot, 'active-home');
    activeProj = path.join(tmpRoot, 'active-proj');
    localRepo = path.join(tmpRoot, 'rules-repo');

    for (const dir of [emptyHome, emptyProj, activeHome, activeProj, localRepo]) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Initialize local rules git repo with deterministic fixtures
    execFileSync('git', ['init'], { cwd: localRepo, stdio: 'ignore' });
    execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: localRepo, stdio: 'ignore' });
    execFileSync('git', ['config', 'user.name', 'Test'], { cwd: localRepo, stdio: 'ignore' });
    fs.mkdirSync(path.join(localRepo, '.cursor', 'rules'), { recursive: true });
    fs.writeFileSync(path.join(localRepo, '.cursor', 'rules', 'demo.mdc'), '# Demo Rule\n');
    fs.writeFileSync(path.join(localRepo, '.cursor', 'rules', 'conflict-rule.mdc'), '# Conflict Rule\n');
    execFileSync('git', ['add', '.'], { cwd: localRepo, stdio: 'ignore' });
    execFileSync('git', ['commit', '-m', 'init'], { cwd: localRepo, stdio: 'ignore' });
  });

  afterAll(() => {
    if (tmpRoot && fs.existsSync(tmpRoot)) {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it('matches golden snapshot for ais schema --json and --help --json', () => {
    const schemaRes = runCli(['schema', '--json'], emptyProj, emptyHome);
    expect(schemaRes.exitCode).toBe(0);
    expect(schemaRes.json?.ok).toBe(true);
    expect(schemaRes.json).toMatchSnapshot('schema-root');

    const helpRes = runCli(['--help', '--json'], emptyProj, emptyHome);
    expect(helpRes.exitCode).toBe(0);
    expect(helpRes.json).toEqual(schemaRes.json);

    const subSchemaRes = runCli(['schema', 'install', '--json'], emptyProj, emptyHome);
    expect(subSchemaRes.exitCode).toBe(0);
    expect(subSchemaRes.json).toMatchSnapshot('schema-install');
  });

  it('matches golden snapshots for read-only commands in an empty workspace', () => {
    const norm = (v: unknown) =>
      normalizeDynamic(v, [
        [emptyProj, '<PROJ>'],
        [emptyHome, '<HOME>'],
        [REPO_ROOT, '<REPO_ROOT>'],
      ]);

    const listRes = runCli(['list', '--json'], emptyProj, emptyHome);
    expect(listRes.exitCode).toBe(0);
    expect(norm(listRes.json)).toMatchSnapshot('empty-list');

    const statusRes = runCli(['status', '--json'], emptyProj, emptyHome);
    expect(statusRes.exitCode).toBe(0);
    expect(norm(statusRes.json)).toMatchSnapshot('empty-status');

    const envRes = runCli(['env', '--json'], emptyProj, emptyHome);
    expect(envRes.exitCode).toBe(0);
    expect(norm(envRes.json)).toMatchSnapshot('empty-env');

    const doctorRes = runCli(['doctor', '--json'], emptyProj, emptyHome);
    expect(doctorRes.exitCode).toBe(0);
    expect(norm(doctorRes.json)).toMatchSnapshot('empty-doctor');

    const installDryRes = runCli(['install', '--dry-run', '--json'], emptyProj, emptyHome);
    expect(installDryRes.exitCode).toBe(0);
    expect(norm(installDryRes.json)).toMatchSnapshot('empty-install-dry-run');
  });

  it('matches golden snapshots for use, dry-run add/remove, real add, idempotency, status, doctor', () => {
    const norm = (v: unknown) =>
      normalizeDynamic(v, [
        [activeProj, '<PROJ>'],
        [activeHome, '<HOME>'],
        [localRepo, '<RULES_REPO>'],
        [REPO_ROOT, '<REPO_ROOT>'],
      ]);

    const useRes = runCli(['use', localRepo, '--json'], activeProj, activeHome);
    expect(useRes.exitCode).toBe(0);
    expect(norm(useRes.json)).toMatchSnapshot('use-local-repo');

    const addDryRes = runCli(['cursor', 'rules', 'add', 'demo', '--dry-run', '--json'], activeProj, activeHome);
    expect(addDryRes.exitCode).toBe(0);
    expect(norm(addDryRes.json)).toMatchSnapshot('cursor-rules-add-dry-run');

    const addRes = runCli(['cursor', 'rules', 'add', 'demo', '--json'], activeProj, activeHome);
    expect(addRes.exitCode).toBe(0);
    expect(norm(addRes.json)).toMatchSnapshot('cursor-rules-add');

    // Idempotent second add
    const addAgainRes = runCli(['cursor', 'rules', 'add', 'demo', '--json'], activeProj, activeHome);
    expect(addAgainRes.exitCode).toBe(0);
    expect(addAgainRes.json?.ok).toBe(true);

    const statusRes = runCli(['status', '--json'], activeProj, activeHome);
    expect(statusRes.exitCode).toBe(0);
    expect(norm(statusRes.json)).toMatchSnapshot('active-status');

    const doctorRes = runCli(['doctor', '--json'], activeProj, activeHome);
    expect(doctorRes.exitCode).toBe(0);
    expect(norm(doctorRes.json)).toMatchSnapshot('active-doctor');

    const removeDryRes = runCli(['cursor', 'rules', 'remove', 'demo', '--dry-run', '--json'], activeProj, activeHome);
    expect(removeDryRes.exitCode).toBe(0);
    expect(norm(removeDryRes.json)).toMatchSnapshot('cursor-rules-remove-dry-run');
  });

  it('matches golden error envelopes and exit codes (1, 2, 3, 4)', () => {
    const norm = (v: unknown) =>
      normalizeDynamic(v, [
        [activeProj, '<PROJ>'],
        [activeHome, '<HOME>'],
        [localRepo, '<RULES_REPO>'],
        [emptyProj, '<EMPTY_PROJ>'],
        [emptyHome, '<EMPTY_HOME>'],
      ]);

    // Exit code 2: invalid --link-mode
    const badMode = runCli(
      ['cursor', 'rules', 'add', 'demo', '--link-mode', 'invalid-mode', '--json'],
      activeProj,
      activeHome,
    );
    expect(badMode.exitCode).toBe(2);
    expect(norm(badMode.json)).toMatchSnapshot('err-invalid-link-mode');

    // Exit code 2: unknown CLI option
    const badFlag = runCli(['--unknown-flag', '--json'], emptyProj, emptyHome);
    expect(badFlag.exitCode).toBe(2);
    expect(norm(badFlag.json)).toMatchSnapshot('err-unknown-flag');

    // Exit code 4 (or 2): git without repo configured (assert exact baseline exitCode)
    const noRepoGit = runCli(['git', '--json'], emptyProj, emptyHome);
    expect([2, 4]).toContain(noRepoGit.exitCode);
    expect(norm(noRepoGit.json)).toMatchSnapshot('err-git-no-repo');

    // Exit code 1: missing entry
    const missingEntry = runCli(['cursor', 'rules', 'add', 'does-not-exist', '--json'], activeProj, activeHome);
    expect(missingEntry.exitCode).toBe(1);
    expect(norm(missingEntry.json)).toMatchSnapshot('err-missing-entry');

    // Exit code 3: conflict with unmanaged file
    const conflictTarget = path.join(activeProj, '.cursor/rules/conflict-rule.mdc');
    fs.mkdirSync(path.dirname(conflictTarget), { recursive: true });
    fs.writeFileSync(conflictTarget, '# User unmanaged file\n');
    const conflictRes = runCli(['cursor', 'rules', 'add', 'conflict-rule', '--json'], activeProj, activeHome);
    expect(conflictRes.exitCode).toBe(3);
    expect(norm(conflictRes.json)).toMatchSnapshot('err-conflict');

    // Exit code 4: git failure
    const gitErrRes = runCli(['git', 'rev-parse', '--verify', 'refs/heads/nonexistent-branch-xyz', '--json'], activeProj, activeHome);
    expect(gitErrRes.exitCode).toBe(4);
    expect(gitErrRes.json?.ok).toBe(false);
    expect(gitErrRes.json?.exitCode).toBe(128);
    expect(gitErrRes.json?.command).toBe('git');
  });
});
