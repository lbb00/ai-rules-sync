import path from 'path';
import fs from 'fs-extra';
import { execa } from 'execa';
import { adapterRegistry } from '../adapters/index.js';
import { resolveToolByCliName } from '../adapters/cli-groups.js';
import { RepoConfig, getConfig, setConfig, getReposBaseDir, getUserProjectConfig } from '../config.js';
import { cloneOrUpdateRepo } from '../git.js';
import { ProjectConfig, RuleEntry, SourceDirConfig, getCombinedProjectConfig, getRuleSection, CURRENT_CONFIG_VERSION, WILDCARD_TOOL } from '../project-config.js';
import { installAllUserEntries, installEntriesForAdapter } from './install.js';
import { getGitEnv } from '../cli/runtime.js';
import { CliError, ExitCode } from '../cli/errors.js';
import { ActionPlanItem } from '../cli/output.js';

type CheckStatus =
  | 'up-to-date'
  | 'update-available'
  | 'ahead'
  | 'diverged'
  | 'no-upstream'
  | 'no-default-branch'
  | 'missing-local'
  | 'not-configured'
  | 'error';

export interface RepoCheckEntry {
  repoUrl: string;
  repoName?: string;
  localPath?: string;
  status: CheckStatus;
  ahead: number;
  behind: number;
  currentCommit?: string;
  upstreamRef?: string;
  message?: string;
}

export interface CheckResult {
  scope: 'project' | 'user';
  total: number;
  updateAvailable: number;
  entries: RepoCheckEntry[];
}

export interface CheckOptions {
  projectPath: string;
  user?: boolean;
  fetch?: boolean;
  target?: string;
}

export type UpdateAction = 'updated' | 'unchanged' | 'would-update' | 'would-clone' | 'error';

export interface UpdateEntry {
  repoUrl: string;
  repoName: string;
  localPath: string;
  action: UpdateAction;
  beforeCommit?: string;
  afterCommit?: string;
  message?: string;
}

export interface UpdateResult {
  scope: 'project' | 'user';
  dryRun: boolean;
  total: number;
  updated: number;
  unchanged: number;
  failed: number;
  reinstalled: boolean;
  entries: UpdateEntry[];
}

export interface InitOptions {
  cwd: string;
  name?: string;
  force?: boolean;
  createDirs?: boolean;
  dryRun?: boolean;
  only?: string[];
  exclude?: string[];
}

export interface InitResult {
  projectPath: string;
  configPath: string;
  createdDirectories: string[];
  changed: boolean;
  dryRun: boolean;
  actions: ActionPlanItem[];
}

function isUrlLike(target: string): boolean {
  return target.includes('://') || target.includes('git@') || target.endsWith('.git');
}

function getConfigSection(config: ProjectConfig, configPath: string[]): Record<string, RuleEntry> {
  return getRuleSection(config, configPath);
}

function collectRepoUrls(config: ProjectConfig): string[] {
  const repoUrls = new Set<string>();

  for (const adapter of adapterRegistry.all()) {
    const section = getConfigSection(config, adapter.configPath);
    for (const value of Object.values(section)) {
      if (typeof value === 'string') {
        repoUrls.add(value);
        continue;
      }
      if (value && typeof value === 'object' && typeof value.url === 'string') {
        repoUrls.add(value.url);
      }
    }
  }

  return Array.from(repoUrls);
}

function filterRepoUrls(repoUrls: string[], repos: Record<string, RepoConfig>, target?: string): string[] {
  if (!target) return repoUrls;

  const matchByName = repos[target];
  if (matchByName) {
    return repoUrls.filter(url => url === matchByName.url);
  }

  if (isUrlLike(target)) {
    return repoUrls.filter(url => url === target);
  }

  throw new Error(`Repository "${target}" not found in configuration.`);
}

function findRepoByUrl(repos: Record<string, RepoConfig>, repoUrl: string): RepoConfig | undefined {
  for (const repo of Object.values(repos)) {
    if (repo.url === repoUrl) {
      return repo;
    }
  }
  return undefined;
}

async function ensureRepoByUrl(repos: Record<string, RepoConfig>, repoUrl: string): Promise<RepoConfig> {
  const existing = findRepoByUrl(repos, repoUrl);
  if (existing) return existing;

  let name = path.basename(repoUrl, '.git');
  if (!name) {
    name = `repo-${Date.now()}`;
  }

  if (repos[name] && repos[name].url !== repoUrl) {
    name = `${name}-${Date.now()}`;
  }

  const repoConfig: RepoConfig = {
    name,
    url: repoUrl,
    path: path.join(getReposBaseDir(), name)
  };

  const newRepos = { ...repos, [name]: repoConfig };
  await setConfig({ repos: newRepos });
  repos[name] = repoConfig;
  return repoConfig;
}

async function runGit(repoPath: string, args: string[]): Promise<string> {
  const result = await execa('git', args, { cwd: repoPath, env: getGitEnv() });
  return result.stdout.trim();
}

async function safeRunGit(repoPath: string, args: string[]): Promise<string | undefined> {
  try {
    return await runGit(repoPath, args);
  } catch {
    return undefined;
  }
}

async function inspectRepo(repoUrl: string, repo: RepoConfig, shouldFetch: boolean): Promise<RepoCheckEntry> {
  const gitPath = path.join(repo.path, '.git');
  const hasRepoDir = await fs.pathExists(repo.path);
  const hasGitDir = hasRepoDir && await fs.pathExists(gitPath);

  if (!hasRepoDir || !hasGitDir) {
    return {
      repoUrl,
      repoName: repo.name,
      localPath: repo.path,
      status: 'missing-local',
      ahead: 0,
      behind: 0,
      message: 'Repository is not cloned locally.'
    };
  }

  if (shouldFetch) {
    try {
      await runGit(repo.path, ['fetch', '--quiet']);
      const remoteHead = await runGit(repo.path, ['ls-remote', '--symref', repoUrl, 'HEAD']);
      if (!/^ref:\s+refs\/heads\//m.test(remoteHead)) {
        return {
          repoUrl,
          repoName: repo.name,
          localPath: repo.path,
          status: 'no-default-branch',
          ahead: 0,
          behind: 0,
          message: 'Remote has no default branch; a fresh clone cannot restore this source.'
        };
      }
    } catch (error: any) {
      return {
        repoUrl,
        repoName: repo.name,
        localPath: repo.path,
        status: 'error',
        ahead: 0,
        behind: 0,
        message: `remote verification failed: ${error.message}`
      };
    }
  }

  const currentCommit = await safeRunGit(repo.path, ['rev-parse', '--short', 'HEAD']);
  const upstreamRef = await safeRunGit(repo.path, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}']);

  if (!upstreamRef) {
    return {
      repoUrl,
      repoName: repo.name,
      localPath: repo.path,
      status: 'no-upstream',
      ahead: 0,
      behind: 0,
      currentCommit,
      message: 'No upstream branch configured.'
    };
  }

  const counts = await safeRunGit(repo.path, ['rev-list', '--left-right', '--count', 'HEAD...@{u}']);
  if (!counts) {
    return {
      repoUrl,
      repoName: repo.name,
      localPath: repo.path,
      status: 'error',
      ahead: 0,
      behind: 0,
      currentCommit,
      upstreamRef,
      message: 'Failed to compare local and upstream commits.'
    };
  }

  const [aheadRaw, behindRaw] = counts.split(/\s+/);
  const ahead = Number.parseInt(aheadRaw || '0', 10);
  const behind = Number.parseInt(behindRaw || '0', 10);

  let status: CheckStatus = 'up-to-date';
  if (ahead > 0 && behind > 0) {
    status = 'diverged';
  } else if (behind > 0) {
    status = 'update-available';
  } else if (ahead > 0) {
    status = 'ahead';
  }

  return {
    repoUrl,
    repoName: repo.name,
    localPath: repo.path,
    status,
    ahead,
    behind,
    currentCommit,
    upstreamRef
  };
}

async function getScopeRepoUrls(options: CheckOptions): Promise<{ scope: 'project' | 'user'; repoUrls: string[]; repos: Record<string, RepoConfig> }> {
  const scope = options.user ? 'user' : 'project';
  const projectConfig = options.user
    ? await getUserProjectConfig()
    : await getCombinedProjectConfig(options.projectPath);
  const config = await getConfig();
  const repos = config.repos || {};

  const repoUrls = filterRepoUrls(collectRepoUrls(projectConfig), repos, options.target);
  return { scope, repoUrls, repos };
}

async function reinstallScopeEntries(scope: 'project' | 'user', projectPath: string): Promise<void> {
  if (scope === 'user') {
    await installAllUserEntries(adapterRegistry.all());
    return;
  }

  const config = await getCombinedProjectConfig(projectPath);
  for (const adapter of adapterRegistry.all()) {
    const section = getConfigSection(config, adapter.configPath);
    if (Object.keys(section).length === 0) {
      continue;
    }
    await installEntriesForAdapter(adapter, projectPath);
  }
}

export async function checkRepositories(options: CheckOptions): Promise<CheckResult> {
  const { scope, repoUrls, repos } = await getScopeRepoUrls(options);
  const entries: RepoCheckEntry[] = [];
  const shouldFetch = options.fetch !== false;

  for (const repoUrl of repoUrls) {
    const repo = findRepoByUrl(repos, repoUrl);
    if (!repo) {
      entries.push({
        repoUrl,
        status: 'not-configured',
        ahead: 0,
        behind: 0,
        message: 'Repository URL exists in config but is not configured locally.'
      });
      continue;
    }

    const inspected = await inspectRepo(repoUrl, repo, shouldFetch);
    entries.push(inspected);
  }

  const updateAvailable = entries.filter(entry => entry.status === 'update-available' || entry.status === 'diverged').length;
  return {
    scope,
    total: entries.length,
    updateAvailable,
    entries
  };
}

function shortHead(repoPath: string): Promise<string | undefined> {
  return safeRunGit(repoPath, ['rev-parse', '--short', 'HEAD']);
}

function shouldConsiderUpdate(checkEntry?: RepoCheckEntry): boolean {
  if (!checkEntry) return true;
  return checkEntry.status === 'update-available' || checkEntry.status === 'diverged' || checkEntry.status === 'missing-local' || checkEntry.status === 'not-configured';
}

export async function updateRepositories(options: CheckOptions & { dryRun?: boolean }): Promise<UpdateResult> {
  const dryRun = options.dryRun === true;
  const checked = await checkRepositories({ ...options, fetch: true });
  const config = await getConfig();
  const repos = config.repos || {};
  const checkByUrl = new Map<string, RepoCheckEntry>(checked.entries.map(entry => [entry.repoUrl, entry]));

  const entries: UpdateEntry[] = [];
  let updated = 0;
  let unchanged = 0;
  let failed = 0;

  for (const entry of checked.entries) {
    const checkEntry = checkByUrl.get(entry.repoUrl);
    if (checkEntry?.status === 'error') {
      failed++;
      entries.push({
        repoUrl: entry.repoUrl,
        repoName: entry.repoName || '(unknown)',
        localPath: entry.localPath || '',
        action: 'error',
        message: entry.message || 'Failed to inspect repository state.'
      });
      continue;
    }

    const isCandidate = shouldConsiderUpdate(checkEntry);
    if (!isCandidate) {
      entries.push({
        repoUrl: entry.repoUrl,
        repoName: entry.repoName || '(unknown)',
        localPath: entry.localPath || '',
        action: 'unchanged',
        beforeCommit: entry.currentCommit
      });
      unchanged++;
      continue;
    }

    const existingRepo = findRepoByUrl(repos, entry.repoUrl);
    if (!existingRepo && dryRun) {
      entries.push({
        repoUrl: entry.repoUrl,
        repoName: '(new)',
        localPath: path.join(getReposBaseDir(), path.basename(entry.repoUrl, '.git') || 'repo'),
        action: 'would-clone',
        message: 'Repository would be configured and cloned.'
      });
      continue;
    }

    try {
      const repo = existingRepo || await ensureRepoByUrl(repos, entry.repoUrl);
      const beforeCommit = await shortHead(repo.path);

      if (dryRun) {
        entries.push({
          repoUrl: repo.url,
          repoName: repo.name,
          localPath: repo.path,
          action: 'would-update',
          beforeCommit
        });
        continue;
      }

      await cloneOrUpdateRepo(repo);
      const afterCommit = await shortHead(repo.path);

      if (!beforeCommit || beforeCommit !== afterCommit) {
        updated++;
        entries.push({
          repoUrl: repo.url,
          repoName: repo.name,
          localPath: repo.path,
          action: 'updated',
          beforeCommit,
          afterCommit
        });
      } else {
        unchanged++;
        entries.push({
          repoUrl: repo.url,
          repoName: repo.name,
          localPath: repo.path,
          action: 'unchanged',
          beforeCommit,
          afterCommit
        });
      }
    } catch (error: any) {
      failed++;
      entries.push({
        repoUrl: entry.repoUrl,
        repoName: existingRepo?.name || '(unknown)',
        localPath: existingRepo?.path || '',
        action: 'error',
        message: error.message
      });
    }
  }

  let reinstalled = false;
  if (!dryRun && failed === 0 && checked.total > 0) {
    await reinstallScopeEntries(checked.scope, options.projectPath);
    reinstalled = true;
  }

  return {
    scope: checked.scope,
    dryRun,
    total: checked.total,
    updated,
    unchanged,
    failed,
    reinstalled,
    entries
  };
}

/**
 * Resolves a user-typed --only/--exclude value to the adapter registry's
 * internal tool name, accepting a CLI group name (e.g. "agy") the same way
 * add-all's --tools and the broadcast groups' --tools already do
 * (resolveToolByCliName in src/adapters/cli-groups.js) — otherwise
 * `--only agy` silently matches nothing since no adapter's `tool` field is
 * literally "agy".
 */
function toAdapterToolName(value: string): string {
  const lowered = value.toLowerCase();
  return resolveToolByCliName(lowered) ?? lowered;
}

function getFilteredAdapters(only?: string[], exclude?: string[]) {
  let adapters = adapterRegistry.all();
  if (only && only.length > 0) {
    const set = new Set(only.map(toAdapterToolName));
    adapters = adapters.filter(a => set.has(a.tool));
  } else if (exclude && exclude.length > 0) {
    const set = new Set(exclude.map(toAdapterToolName));
    adapters = adapters.filter(a => !set.has(a.tool));
  }
  return adapters;
}

/**
 * Subtypes whose repo content is the *same thing* regardless of which tool
 * reads it (a skill or a rule doesn't change meaning between claude/cursor/
 * codex), so multiple tools can point at one shared repo directory for them.
 * Deliberately a fixed list, not derived from adapter counts or reused from
 * `BROADCAST_GROUPS` (cli-groups.ts): that map answers "which subtypes get a
 * broadcast CLI verb" and folds 'md' + 'file' into one 'md' group for UX
 * convenience, but CLAUDE.md and AGENTS.md are different files with
 * different content — sharing a directory for them would be wrong even
 * though they're broadcast together. This list answers a narrower question
 * ("can two tools safely point at the same repo directory for this
 * subtype"), so 'md' and 'file' must stay off it despite being on
 * BROADCAST_GROUPS.
 */
const SHAREABLE_TEMPLATE_SUBTYPES: readonly string[] = ['skills', 'agents', 'rules', 'commands', 'prompts'];

function buildTemplateSourceDirConfig(adapters: ReturnType<typeof adapterRegistry.all>): SourceDirConfig {
  const sourceDir: SourceDirConfig = {};

  const adaptersBySubtype = new Map<string, typeof adapters>();
  for (const adapter of adapters) {
    const list = adaptersBySubtype.get(adapter.subtype) || [];
    list.push(adapter);
    adaptersBySubtype.set(adapter.subtype, list);
  }

  for (const subtypeAdapters of adaptersBySubtype.values()) {
    const subtype = subtypeAdapters[0].subtype;
    const distinctTools = new Set(subtypeAdapters.map(a => a.tool));
    const shareable = SHAREABLE_TEMPLATE_SUBTYPES.includes(subtype) && distinctTools.size >= 2;

    if (shareable) {
      // Flat shared directory, e.g. sourceDir['*'].skills = 'skills'. Content
      // for different tools under this subtype coexists in one directory,
      // disambiguated at discovery time by each adapter's fileSuffixes/mode.
      const wildcardSection = sourceDir[WILDCARD_TOOL] || {};
      wildcardSection[subtype] = subtype;
      sourceDir[WILDCARD_TOOL] = wildcardSection;
      continue;
    }

    // Not shareable (tool-specific content) or only one tool left after
    // --only/--exclude filtering (sharing would be pointless) — fall back
    // to one explicit entry per adapter, same as pre-wildcard behavior.
    for (const adapter of subtypeAdapters) {
      const toolSection = sourceDir[adapter.tool] || {};
      if (!toolSection[adapter.subtype]) {
        toolSection[adapter.subtype] = adapter.defaultSourceDir;
      }
      sourceDir[adapter.tool] = toolSection;
    }
  }

  return sourceDir;
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) {
    return '[' + value.map(canonicalJson).join(',') + ']';
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => JSON.stringify(k) + ':' + canonicalJson(v));
    return '{' + entries.join(',') + '}';
  }
  return JSON.stringify(value);
}

export async function initRulesRepository(options: InitOptions): Promise<InitResult> {
  const dryRun = options.dryRun === true;
  const projectPath = options.name
    ? path.resolve(options.cwd, options.name)
    : path.resolve(options.cwd);

  const adapters = getFilteredAdapters(options.only, options.exclude);
  const sourceDir = buildTemplateSourceDirConfig(adapters);
  const desiredConfig = { version: CURRENT_CONFIG_VERSION, sourceDir };

  const configPath = path.join(projectPath, 'ai-rules-sync.json');
  const configExists = await fs.pathExists(configPath);
  const actions: ActionPlanItem[] = [];
  let configChanged = true;

  if (configExists) {
    let existing: unknown;
    let parseFailed = false;
    try {
      existing = await fs.readJson(configPath);
    } catch {
      parseFailed = true;
    }

    if (!parseFailed && canonicalJson(existing) === canonicalJson(desiredConfig)) {
      // Idempotent no-op: config already matches desired state
      configChanged = false;
      actions.push({
        op: 'write-config',
        targetPath: configPath,
        status: 'noop',
        reason: 'already-up-to-date',
      });
    } else if (!options.force) {
      throw new CliError(`"${configPath}" already exists with different content. Use --force to overwrite.`, {
        code: 'INIT_CONFLICT',
        exitCode: ExitCode.CONFLICT,
        path: configPath,
        hint: 'Pass --force to overwrite the existing ai-rules-sync.json.',
        next: [`ais init${options.name ? ' ' + options.name : ''} --force`],
      });
    } else {
      actions.push({
        op: 'write-config',
        targetPath: configPath,
        status: dryRun ? 'will-do' : 'done',
        reason: 'overwrite (--force)',
      });
    }
  } else {
    actions.push({
      op: 'write-config',
      targetPath: configPath,
      status: dryRun ? 'will-do' : 'done',
    });
  }

  if (!dryRun) {
    await fs.ensureDir(projectPath);
    if (configChanged) {
      await fs.writeJson(configPath, desiredConfig, { spaces: 2 });
    }
  }

  const createdDirectories: string[] = [];
  let dirsChanged = false;
  if (options.createDirs !== false) {
    // Build directories from the generated sourceDir config, not from the
    // adapter list directly — a wildcard entry (sourceDir['*'].skills) means
    // one shared directory, not one per adapter that happens to share it.
    const dirs = new Set<string>();
    for (const toolSection of Object.values(sourceDir)) {
      if (!toolSection) continue;
      for (const value of Object.values(toolSection)) {
        const relativeDir = typeof value === 'string' ? value : value.dir;
        if (!relativeDir || relativeDir === '.') {
          continue;
        }
        dirs.add(relativeDir);
      }
    }

    for (const relativeDir of Array.from(dirs).sort()) {
      const fullDir = path.join(projectPath, relativeDir);
      const exists = await fs.pathExists(fullDir);
      if (!exists) {
        dirsChanged = true;
        if (!dryRun) {
          await fs.ensureDir(fullDir);
        }
        createdDirectories.push(fullDir);
        actions.push({
          op: 'mkdir',
          targetPath: fullDir,
          status: dryRun ? 'will-do' : 'done',
        });
      } else {
        actions.push({
          op: 'mkdir',
          targetPath: fullDir,
          status: 'noop',
          reason: 'already-exists',
        });
      }
    }
  }

  return {
    projectPath,
    configPath,
    createdDirectories,
    changed: configChanged || dirsChanged,
    dryRun,
    actions,
  };
}
