#!/usr/bin/env node
import { Command, Help } from 'commander';
import chalk from 'chalk';
import path from 'path';
import fs from 'fs-extra';
import { getConfig, setConfig, getConfigDir, getReposBaseDir, getUserConfigPath, getUserProjectConfig, RepoConfig } from './config.js';
import { cloneOrUpdateRepo, getRemoteUrl, runGitCommand, runGitCapture } from './git.js';
import { isLocalPath, resolveLocalPath } from './utils.js';
import { getCombinedProjectConfig, getConfigSource, getRepoSourceConfig, getSourceDir, ProjectConfig } from './project-config.js';
import { checkAndPromptCompletion, forceInstallCompletion } from './completion.js';
import { getCompletionScript, resolveCompletionAdapter } from './completion/scripts.js';
import { adapterRegistry } from './adapters/index.js';
import { SyncAdapter } from './adapters/types.js';
import { registerToolGroup } from './cli/tool-group.js';
import { registerBroadcastGroups } from './cli/broadcast.js';
import { cliNameForTool, resolveToolByCliName } from './adapters/cli-groups.js';
import { getTargetRepo } from './commands/helpers.js';
import { handleImport, previewImport } from './commands/handlers.js';
import { installEntriesForTool, installAllUserEntries } from './commands/install.js';
import { discoverAllEntries, handleAddAll } from './commands/add-all.js';
import { parseSourceDirParams } from './cli/source-dir-parser.js';
import { parseCsvOption } from './cli/csv-option.js';
import {
  setRepoSourceDir,
  clearRepoSourceDir,
  showRepoConfig,
  listRepos,
  removeRepoConfig,
  pruneRepoConfigs,
  setProfile,
  removeProfile,
  listProfiles,
  handleUserConfigShow,
  handleUserConfigSet,
  handleUserConfigReset
} from './commands/config.js';
import { getFormattedVersion, getVersionInfo } from './commands/version.js';
import { checkRepositories, updateRepositories, initRulesRepository } from './commands/lifecycle.js';
import { runDoctor } from './commands/doctor.js';
import { buildEnvironmentInfo } from './commands/environment.js';
import { resolveStatusRepository } from './commands/status.js';
import { buildSupportedSections, inspectConfigCompatibility } from './commands/config-compatibility.js';
import { groupSearchEntries } from './commands/search.js';
import { CliError, CliExitSignal, ExitCode, type ExitCodeValue, parseLinkModeOption } from './errors.js';
import { exitWithCode } from './cli/runner.js';
import { configureRuntime, initRuntimeFromArgv, isJsonMode } from './runtime.js';
import { emitCommandError, emitJson, runWithStderrLogs } from './cli/output.js';
import { buildCliSchema, buildConfigSchema, ConfigSchemaKind } from './cli/schema.js';
import { installBundledSkill, readBundledSkill } from './cli/skill.js';

initRuntimeFromArgv(process.argv);

const versionInfo = await getVersionInfo();

const program = new Command();

function collect(value: string, previous: string[]): string[] {
  return previous ? previous.concat([value]) : [value];
}

function getAdapterEntryCount(config: ProjectConfig, adapter: SyncAdapter): number {
  const [topLevel, subLevel] = adapter.configPath;

  const topConfig = (config as any)[topLevel];
  if (!topConfig || typeof topConfig !== 'object') {
    return 0;
  }

  const section = topConfig[subLevel];
  if (!section || typeof section !== 'object') {
    return 0;
  }

  return Object.keys(section).length;
}

function collectToolCounts(config: ProjectConfig): { perTool: Record<string, number>; total: number } {
  const raw: Record<string, number> = {};
  let total = 0;

  for (const adapter of adapterRegistry.all()) {
    const count = getAdapterEntryCount(config, adapter);
    if (count === 0) {
      continue;
    }
    raw[adapter.tool] = (raw[adapter.tool] || 0) + count;
    total += count;
  }

  const perTool: Record<string, number> = {};
  for (const key of Object.keys(raw).sort((a, b) => a.localeCompare(b))) {
    perTool[key] = raw[key];
  }

  return { perTool, total };
}

function formatCheckStatus(status: string): string {
  switch (status) {
    case 'up-to-date':
      return chalk.green('up-to-date');
    case 'update-available':
      return chalk.yellow('update-available');
    case 'diverged':
      return chalk.yellow('diverged');
    case 'ahead':
      return chalk.blue('ahead');
    case 'no-upstream':
      return chalk.gray('no-upstream');
    case 'no-default-branch':
      return chalk.red('no-default-branch');
    case 'missing-local':
      return chalk.yellow('missing-local');
    case 'not-configured':
      return chalk.yellow('not-configured');
    default:
      return chalk.red(status);
  }
}

const sortedToolCliNames = Array.from(
  new Set(adapterRegistry.all().map(a => cliNameForTool(a.tool)))
).sort((a, b) => a.localeCompare(b));

program
  .enablePositionalOptions()
  .name('ais')
  .description('AI Rules Sync - Sync agent rules from git repository')
  .version(versionInfo.projectVersion, '-v, --version', 'Display version information')
  .option('-t, --target <repoName>', 'Specify target rule repository (name or URL)')
  .option('--no-input', 'Disable interactive prompts and fail fast if input is required')
  .option('--non-interactive', 'Alias for --no-input')
  .option('-y, --yes', 'Automatically answer yes to non-destructive prompts')
  .option('--json', 'Output machine-readable JSON to stdout (implies --no-input)')
  .hook('preAction', (thisCommand, actionCommand) => {
    const globalOpts = thisCommand.opts();
    const localOpts = actionCommand.opts();
    configureRuntime({
      json: Boolean(globalOpts.json || localOpts.json || isJsonMode()),
      noInput: Boolean(globalOpts.input === false || globalOpts.nonInteractive),
      yes: Boolean(globalOpts.yes),
    });
  });

// ============ Use command ============
program
  .command('use')
  .description('Configure rules repository (URL or local path)')
  .argument('[urlOrName]', 'Git repository URL, local path, or configured repo name')
  .option('--dry-run', 'Preview changes without modifying config or cloning')
  .option('--json', 'Output result as JSON')
  .action(async (urlOrName: string | undefined, cmdOptions: { dryRun?: boolean; json?: boolean }) => {
    const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
    const dryRun = Boolean(cmdOptions.dryRun);
    try {
      const config = await getConfig();

      if (!urlOrName) {
        if (config.currentRepo && config.repos[config.currentRepo]) {
          const current = config.repos[config.currentRepo];
          if (useJson) {
            emitJson({
              ok: true,
              command: 'use',
              dryRun,
              changed: false,
              exitCode: ExitCode.SUCCESS,
              currentRepo: current.name,
              repository: current,
              errors: [],
            });
          } else {
            console.log(chalk.blue(`Current repository: ${config.currentRepo} (${current.url})`));
          }
          return;
        }
        throw new CliError('Please provide a git repository URL, local path, or configured repository name.', {
          code: 'INVALID_USAGE',
          exitCode: ExitCode.INVALID_USAGE,
          hint: 'Pass a git URL, local directory, or configured repo name.',
          next: ['ais use <git-url-or-path>', 'ais list --json'],
        });
      }

      if (config.repos && config.repos[urlOrName]) {
        const targetRepo = config.repos[urlOrName];
        const changed = config.currentRepo !== urlOrName;
        if (!dryRun) {
          if (changed) {
            await setConfig({ currentRepo: urlOrName });
          }
          if (useJson) await runWithStderrLogs(() => cloneOrUpdateRepo(targetRepo));
          else await cloneOrUpdateRepo(targetRepo);
        }
        if (useJson) {
          emitJson({
            ok: true,
            command: 'use',
            dryRun,
            changed,
            exitCode: ExitCode.SUCCESS,
            currentRepo: urlOrName,
            repository: targetRepo,
            actions: [{
              op: 'write-config',
              entry: urlOrName,
              targetPath: targetRepo.path,
              status: changed ? (dryRun ? 'will-do' : 'done') : 'noop',
              ...(changed ? {} : { reason: 'already-current' }),
            }],
            errors: [],
          });
        } else {
          console.log(chalk.green(dryRun
            ? `[DRY RUN] Would switch to repository: ${urlOrName}`
            : `Switched to repository: ${urlOrName}`));
        }
        return;
      }

      const isUrl = urlOrName.includes('://') || urlOrName.includes('git@') || urlOrName.endsWith('.git');

      if (isUrl) {
        const url = urlOrName;
        let name = path.basename(url, '.git');
        if (!name) name = 'default';

        const existing = config.repos?.[name];
        const alreadySame = existing && existing.url === url && config.currentRepo === name;

        if (!useJson && existing && existing.url !== url) {
          console.log(chalk.yellow(`Warning: Repository with name "${name}" already exists. Overwriting...`));
        }

        const repoDir = path.join(getReposBaseDir(), name);
        const newRepo: RepoConfig = { name, url, path: repoDir };

        if (!dryRun) {
          const newRepos = { ...(config.repos || {}), [name]: newRepo };
          await setConfig({ currentRepo: name, repos: newRepos });
          if (useJson) await runWithStderrLogs(() => cloneOrUpdateRepo(newRepo));
          else await cloneOrUpdateRepo(newRepo);
        }

        if (useJson) {
          emitJson({
            ok: true,
            command: 'use',
            dryRun,
            changed: !alreadySame,
            exitCode: ExitCode.SUCCESS,
            currentRepo: name,
            repository: newRepo,
            actions: [
              { op: 'write-config', entry: name, status: alreadySame ? 'noop' : (dryRun ? 'will-do' : 'done') },
              { op: 'clone', entry: name, sourcePath: url, targetPath: repoDir, status: dryRun ? 'will-do' : 'done' },
            ],
            errors: [],
          });
        } else if (dryRun) {
          console.log(chalk.green(`[DRY RUN] Would configure repository: ${name} (${url}) -> ${repoDir}`));
        } else {
          console.log(chalk.green(`Configured repository: ${name} (${url})`));
          console.log(chalk.green('Repository ready.'));
        }
      } else if (isLocalPath(urlOrName)) {
        const resolvedPath = await resolveLocalPath(urlOrName, process.cwd());
        if (!resolvedPath) {
          throw new CliError(`Path "${urlOrName}" does not exist or is not a directory.`, {
            code: 'INVALID_USAGE',
            exitCode: ExitCode.INVALID_USAGE,
            path: urlOrName,
          });
        }
        const remoteUrl = await getRemoteUrl(resolvedPath);
        const isGit = await fs.pathExists(path.join(resolvedPath, '.git'));

        if (isGit && remoteUrl) {
          const name = path.basename(resolvedPath) || 'local-repo';
          const symlinkPath = path.join(getReposBaseDir(), name);

          if (await fs.pathExists(symlinkPath)) {
            const stat = await fs.lstat(symlinkPath);
            if (stat.isSymbolicLink()) {
              const target = await fs.realpath(symlinkPath);
              if (path.resolve(target) === path.resolve(resolvedPath)) {
                const existingRepo = config.repos?.[name] ?? { name, url: remoteUrl, path: symlinkPath };
                const changed = config.currentRepo !== name || !config.repos?.[name];
                if (!dryRun) {
                  const newRepos = { ...(config.repos || {}), [name]: existingRepo };
                  await setConfig({ currentRepo: name, repos: newRepos });
                  if (useJson) await runWithStderrLogs(() => cloneOrUpdateRepo(existingRepo));
                  else await cloneOrUpdateRepo(existingRepo);
                }
                if (useJson) {
                  emitJson({
                    ok: true,
                    command: 'use',
                    dryRun,
                    changed,
                    exitCode: ExitCode.SUCCESS,
                    currentRepo: name,
                    repository: existingRepo,
                    actions: [{ op: 'write-config', entry: name, targetPath: symlinkPath, status: changed ? (dryRun ? 'will-do' : 'done') : 'noop' }],
                    errors: [],
                  });
                } else {
                  console.log(chalk.green(dryRun
                    ? `[DRY RUN] Would switch to repository: ${name} (${resolvedPath})`
                    : `Switched to repository: ${name} (${resolvedPath})`));
                }
                return;
              }
            }
            throw new CliError(`Repository "${name}" already exists at ${symlinkPath}.`, {
              code: 'TARGET_CONFLICT',
              exitCode: ExitCode.CONFLICT,
              path: symlinkPath,
              hint: `Use "ais use ${name}" to switch, or remove it first with "ais config repo remove ${name}".`,
              next: [`ais use ${name}`, `ais config repo remove ${name}`],
            });
          }

          for (const repo of Object.values(config.repos || {})) {
            if (repo.url === remoteUrl) {
              throw new CliError(`Repository with remote "${remoteUrl}" is already configured as "${repo.name}".`, {
                code: 'TARGET_CONFLICT',
                exitCode: ExitCode.CONFLICT,
                hint: `Use "ais use ${repo.name}" to switch.`,
                next: [`ais use ${repo.name}`],
              });
            }
          }

          const newRepo: RepoConfig = { name, url: remoteUrl, path: symlinkPath };
          if (!dryRun) {
            await fs.ensureDir(getReposBaseDir());
            await fs.symlink(resolvedPath, symlinkPath);
            const newRepos = { ...(config.repos || {}), [name]: newRepo };
            await setConfig({ currentRepo: name, repos: newRepos });
            if (useJson) await runWithStderrLogs(() => cloneOrUpdateRepo(newRepo));
            else await cloneOrUpdateRepo(newRepo);
          }

          if (useJson) {
            emitJson({
              ok: true,
              command: 'use',
              dryRun,
              changed: true,
              exitCode: ExitCode.SUCCESS,
              currentRepo: name,
              repository: newRepo,
              actions: [
                { op: 'link', entry: name, sourcePath: resolvedPath, targetPath: symlinkPath, status: dryRun ? 'will-do' : 'done' },
                { op: 'write-config', entry: name, status: dryRun ? 'will-do' : 'done' },
              ],
              errors: [],
            });
          } else if (dryRun) {
            console.log(chalk.green(`[DRY RUN] Would configure repository: ${name} (${remoteUrl}) -> ${symlinkPath}`));
          } else {
            console.log(chalk.green(`Configured repository: ${name} (${remoteUrl})`));
            console.log(chalk.gray(`  Symlinked: ${symlinkPath} -> ${resolvedPath}`));
            console.log(chalk.green('Repository ready.'));
          }
        } else {
          let name = path.basename(resolvedPath) || 'local-repo';
          const existingSame = config.repos && config.repos[name] && config.repos[name].path === resolvedPath;
          if (config.repos && config.repos[name] && config.repos[name].path !== resolvedPath) {
            name = `${name}-${Date.now()}`;
          }
          const url = remoteUrl || resolvedPath;
          const newRepo: RepoConfig = { name, url, path: resolvedPath };
          const changed = !(existingSame && config.currentRepo === name);

          if (!dryRun) {
            const newRepos = { ...(config.repos || {}), [name]: newRepo };
            await setConfig({ currentRepo: name, repos: newRepos });
            if (useJson) await runWithStderrLogs(() => cloneOrUpdateRepo(newRepo));
            else await cloneOrUpdateRepo(newRepo);
          }

          if (useJson) {
            emitJson({
              ok: true,
              command: 'use',
              dryRun,
              changed,
              exitCode: ExitCode.SUCCESS,
              currentRepo: name,
              repository: newRepo,
              actions: [{ op: 'write-config', entry: name, targetPath: resolvedPath, status: changed ? (dryRun ? 'will-do' : 'done') : 'noop' }],
              errors: [],
            });
          } else if (dryRun) {
            console.log(chalk.green(`[DRY RUN] Would configure local repository: ${name} (${resolvedPath})`));
          } else {
            console.log(chalk.green(`Configured local repository: ${name} (${resolvedPath})`));
            console.log(chalk.green('Repository ready.'));
          }
        }
      } else {
        throw new CliError(`Repository "${urlOrName}" not found in configuration.`, {
          code: 'REPO_NOT_FOUND',
          exitCode: ExitCode.INVALID_USAGE,
          hint: 'Use "ais use <url>" or "ais use <local-path>" to add a repository.',
          next: ['ais list --json', 'ais use <git-url-or-path>'],
        });
      }
    } catch (error: any) {
      const code = emitCommandError('use', error, { json: useJson });
      exitWithCode(code);
    }
  });

// ============ List command ============
program
  .command('list')
  .alias('ls')
  .description('List all configured rules git repositories')
  .option('--json', 'Output repositories as JSON')
  .action(async (cmdOptions: { json?: boolean }) => {
    const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
    try {
      const config = await getConfig();
      const repos = config.repos || {};
      const names = Object.keys(repos).sort((a, b) => a.localeCompare(b));

      if (useJson) {
        const repositories = names.map(name => ({
          name,
          url: repos[name].url,
          path: repos[name].path,
          isCurrent: name === config.currentRepo
        }));
        emitJson({
          ok: true,
          command: 'list',
          exitCode: ExitCode.SUCCESS,
          currentRepo: config.currentRepo || null,
          repositories,
          errors: [],
        });
        return;
      }

      if (names.length === 0) {
        console.log(chalk.yellow('No repositories configured. Use "ais use [url]" to configure.'));
        return;
      }

      console.log(chalk.bold('Configured repositories:'));
      for (const name of names) {
        const repo = repos[name];
        const isCurrent = name === config.currentRepo;
        const prefix = isCurrent ? chalk.green('* ') : '  ';
        const isLocal = !repo.url.includes('://') && !repo.url.includes('git@');
        const repoLabel = isLocal ? repo.path : repo.url;
        console.log(`${prefix}${chalk.cyan(name)} ${chalk.gray(`(${repoLabel})`)}`);
        if (isCurrent && !isLocal) {
          console.log(`    Local path: ${repo.path}`);
        }
      }
    } catch (error: any) {
      const code = emitCommandError('list', error, { json: useJson });
      exitWithCode(code);
    }
  });

program
  .command('status')
  .description('Show repository and configuration status')
  .option('-g, --global', 'Include user config status')
  .option('-u, --user', 'Alias for --global')
  .option('--json', 'Output status as JSON')
  .action(async (cmdOptions: { global?: boolean; user?: boolean; json?: boolean }) => {
    const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
    try {
      const globalConfig = await getConfig();
      const selectedRepo = resolveStatusRepository(globalConfig.repos, globalConfig.currentRepo, program.opts().target);
      const repoExists = selectedRepo ? await fs.pathExists(selectedRepo.path) : false;

      const projectPath = process.cwd();
      const projectConfigSource = await getConfigSource(projectPath);
      const projectConfig = await getCombinedProjectConfig(projectPath);
      const projectCounts = collectToolCounts(projectConfig);
      const supportedSections = buildSupportedSections(adapterRegistry.all());
      const projectCompatibility = inspectConfigCompatibility(projectConfig, supportedSections, versionInfo.projectVersion);

      let userStatus:
        | {
            path: string;
            exists: boolean;
            totalEntries: number;
            perTool: Record<string, number>;
            compatibility: ReturnType<typeof inspectConfigCompatibility>;
          }
        | undefined;
      if (cmdOptions.global || cmdOptions.user) {
        const userConfigPath = await getUserConfigPath();
        const userConfigExists = await fs.pathExists(userConfigPath);
        const userConfig = await getUserProjectConfig();
        const userCounts = collectToolCounts(userConfig);
        userStatus = {
          path: userConfigPath,
          exists: userConfigExists,
          totalEntries: userCounts.total,
          perTool: userCounts.perTool,
          compatibility: inspectConfigCompatibility(userConfig, supportedSections, versionInfo.projectVersion)
        };
      }

      const statusPayload = {
        ok: true,
        command: 'status',
        exitCode: ExitCode.SUCCESS,
        repository: selectedRepo
          ? {
              name: selectedRepo.name,
              url: selectedRepo.url,
              path: selectedRepo.path,
              exists: repoExists,
              selectedByTarget: !!program.opts().target
            }
          : null,
        project: {
          path: projectPath,
          configSource: projectConfigSource,
          totalEntries: projectCounts.total,
          perTool: projectCounts.perTool,
          compatibility: projectCompatibility
        },
        user: userStatus,
        errors: [],
      };

      if (useJson) {
        emitJson(statusPayload);
        return;
      }

      console.log(chalk.bold('Repository:'));
      if (!selectedRepo) {
        console.log(chalk.yellow('  No repository configured. Use "ais use <url>" first.'));
      } else {
        console.log(`  Name: ${chalk.cyan(selectedRepo.name)}${program.opts().target ? chalk.gray(' (selected by --target)') : ''}`);
        console.log(`  URL: ${chalk.gray(selectedRepo.url)}`);
        console.log(`  Path: ${selectedRepo.path}`);
        console.log(`  Available locally: ${repoExists ? chalk.green('yes') : chalk.red('no')}`);
      }

      console.log(chalk.bold('\nProject:'));
      console.log(`  Path: ${projectPath}`);
      console.log(`  Config source: ${projectConfigSource}`);
      console.log(`  Configured entries: ${projectCounts.total}`);
      for (const message of projectCompatibility.messages) console.log(chalk.yellow(`  Warning: ${message}`));
      if (projectCounts.total > 0) {
        for (const [tool, count] of Object.entries(projectCounts.perTool)) {
          console.log(`    - ${tool}: ${count}`);
        }
      }

      if (userStatus) {
        console.log(chalk.bold('\nUser config:'));
        console.log(`  Path: ${userStatus.path}`);
        console.log(`  Exists: ${userStatus.exists ? chalk.green('yes') : chalk.red('no')}`);
        console.log(`  Configured entries: ${userStatus.totalEntries}`);
        for (const message of userStatus.compatibility.messages) console.log(chalk.yellow(`  Warning: ${message}`));
        if (userStatus.totalEntries > 0) {
          for (const [tool, count] of Object.entries(userStatus.perTool)) {
            console.log(`    - ${tool}: ${count}`);
          }
        }
      }
    } catch (error: any) {
      const code = emitCommandError('status', error, { json: useJson });
      exitWithCode(code);
    }
  });

program
  .command('env')
  .description('Show AIS runtime, config, and repository diagnostics')
  .option('--json', 'Output diagnostics as JSON')
  .action(async (cmdOptions: { json?: boolean }) => {
    const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
    try {
      const config = await getConfig();
      const info = await buildEnvironmentInfo({
        version: versionInfo.projectVersion,
        executable: process.argv[1],
        configDir: getConfigDir(),
        userConfigPath: await getUserConfigPath(),
        currentRepo: config.currentRepo ? config.repos[config.currentRepo] : undefined,
      });
      if (useJson) {
        emitJson({ ok: true, command: 'env', exitCode: ExitCode.SUCCESS, ...info, errors: [] });
      } else {
        console.log(chalk.bold('AIS environment:'));
        for (const [key, value] of Object.entries(info)) {
          console.log(`  ${key}: ${typeof value === 'object' ? JSON.stringify(value) : value}`);
        }
      }
    } catch (error: any) {
      const code = emitCommandError('env', error, { json: useJson });
      exitWithCode(code);
    }
  });

program
  .command('search [query]')
  .description('Search entries available in the rules repository')
  .option('--tools <tools>', 'Filter by tools (comma-separated)')
  .option('--adapters <adapters>', 'Filter by adapter names (comma-separated)')
  .option('--configured', 'Show only entries already in project config')
  .option('--unconfigured', 'Show only entries not in project config')
  .option('--by-adapter', 'Expand one row per compatible adapter')
  .option('--json', 'Output search results as JSON')
  .action(async (query: string | undefined, cmdOptions: { tools?: string; adapters?: string; configured?: boolean; unconfigured?: boolean; byAdapter?: boolean; json?: boolean }) => {
    const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
    try {
      if (cmdOptions.configured && cmdOptions.unconfigured) {
        throw new CliError('Cannot use both --configured and --unconfigured together.', {
          code: 'INVALID_USAGE',
          exitCode: ExitCode.INVALID_USAGE,
        });
      }

      const opts = program.opts();
      const repo = await getTargetRepo(opts);
      const tools = parseCsvOption(cmdOptions.tools);
      const adapters = parseCsvOption(cmdOptions.adapters);
      const normalizedQuery = (query || '').trim().toLowerCase();

      let entries = await discoverAllEntries(process.cwd(), repo, adapterRegistry, {
        tools,
        adapters
      });

      if (normalizedQuery) {
        entries = entries.filter(entry => {
          const haystacks = [
            entry.entryName,
            entry.sourceName,
            entry.adapter.name,
            entry.adapter.tool,
            entry.adapter.subtype
          ];
          return haystacks.some(value => value.toLowerCase().includes(normalizedQuery));
        });
      }

      if (cmdOptions.configured) {
        entries = entries.filter(entry => entry.alreadyInConfig);
      }
      if (cmdOptions.unconfigured) {
        entries = entries.filter(entry => !entry.alreadyInConfig);
      }

      const serialized = entries.map(entry => ({
        adapter: entry.adapter.name,
        tool: entry.adapter.tool,
        subtype: entry.adapter.subtype,
        entryName: entry.entryName,
        sourceName: entry.sourceName,
        sourcePath: path.relative(repo.path, entry.sourcePath),
        isDirectory: entry.isDirectory,
        configured: entry.alreadyInConfig
      }));

      const assets = groupSearchEntries(serialized);
      const outputEntries = cmdOptions.byAdapter ? serialized : assets;

      if (useJson) {
        emitJson({
          ok: true,
          command: 'search',
          exitCode: ExitCode.SUCCESS,
          repository: {
            name: repo.name,
            url: repo.url
          },
          query: query || null,
          view: cmdOptions.byAdapter ? 'adapter' : 'asset',
          total: outputEntries.length,
          entries: outputEntries,
          errors: [],
        });
        return;
      }

      if (outputEntries.length === 0) {
        console.log(chalk.yellow('No matching entries found.'));
        return;
      }

      if (!cmdOptions.byAdapter) {
        console.log(chalk.bold(`Found ${assets.length} assets:`));
        for (const asset of assets) {
          const configured = asset.configuredTools.length > 0 ? `; configured: ${asset.configuredTools.join(', ')}` : '';
          console.log(`  - ${asset.entryName} ${chalk.gray(`[${asset.subtype}; tools: ${asset.compatibleTools.join(', ')}${configured}]` )}`);
        }
        return;
      }

      const grouped = new Map<string, typeof serialized>();
      for (const item of serialized) {
        const list = grouped.get(item.adapter) || [];
        list.push(item);
        grouped.set(item.adapter, list);
      }
      console.log(chalk.bold(`Found ${serialized.length} adapter entries:`));
      for (const [adapterName, items] of grouped) {
        console.log(chalk.cyan(`\n${adapterName} (${items.length})`));
        for (const item of items) console.log(`  - ${item.entryName}${item.configured ? chalk.gray(' [configured]') : ''}`);
      }
    } catch (error: any) {
      const code = emitCommandError('search', error, { json: useJson });
      exitWithCode(code);
    }
  });

program
  .command('check')
  .description('Check for repository updates used by current config')
  .option('-g, --global', 'Check repositories from user config')
  .option('-u, --user', 'Alias for --global')
  .option('--no-fetch', 'Skip git fetch before checking')
  .option('--json', 'Output results as JSON')
  .action(async (cmdOptions: { global?: boolean; user?: boolean; fetch?: boolean; json?: boolean }) => {
    const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
    try {
      const opts = program.opts();
      const result = await checkRepositories({
        projectPath: process.cwd(),
        user: Boolean(cmdOptions.global || cmdOptions.user),
        fetch: cmdOptions.fetch,
        target: opts.target
      });

      if (useJson) {
        emitJson({ ok: true, command: 'check', exitCode: ExitCode.SUCCESS, ...result, errors: [] });
        return;
      }

      if (result.total === 0) {
        console.log(chalk.yellow('No repository references found in the selected config.'));
        return;
      }

      console.log(chalk.bold(`Repository check (${result.scope} scope):`));
      for (const entry of result.entries) {
        const name = entry.repoName || entry.repoUrl;
        const counts =
          entry.status === 'update-available' || entry.status === 'ahead' || entry.status === 'diverged'
            ? chalk.gray(` (ahead ${entry.ahead}, behind ${entry.behind})`)
            : '';
        const detail = entry.message ? chalk.gray(` - ${entry.message}`) : '';
        console.log(`  - ${chalk.cyan(name)}: ${formatCheckStatus(entry.status)}${counts}${detail}`);
      }

      const attention = result.entries.filter(entry => entry.status !== 'up-to-date');
      if (result.updateAvailable > 0) {
        console.log(chalk.yellow(`\n${result.updateAvailable} repositories have updates available.`));
      } else if (attention.length > 0) {
        console.log(chalk.yellow(`\n${attention.length} repositories need attention.`));
      } else {
        console.log(chalk.green('\nAll repositories are up-to-date.'));
      }
    } catch (error: any) {
      const code = emitCommandError('check', error, { json: useJson });
      exitWithCode(code);
    }
  });

program
  .command('doctor')
  .description('Verify configured entries have healthy symlinks (read-only)')
  .option('-g, --global', 'Also check user config entries')
  .option('-u, --user', 'Alias for --global')
  .option('--remote', 'Also fetch and verify referenced repositories are recoverable')
  .option('--no-fetch', 'Do not fetch when using --remote')
  .option('--json', 'Output results as JSON')
  .action(async (cmdOptions: { global?: boolean; user?: boolean; remote?: boolean; fetch?: boolean; json?: boolean }) => {
    const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
    try {
      const globalConfig = await getConfig();
      const includeUser = Boolean(cmdOptions.global || cmdOptions.user);
      const result = await runDoctor(adapterRegistry.all(), process.cwd(), globalConfig.repos || {}, { user: includeUser });
      const remote = cmdOptions.remote ? await checkRepositories({
        projectPath: process.cwd(),
        user: includeUser,
        fetch: cmdOptions.fetch,
        target: program.opts().target,
      }) : undefined;

      const remoteProblems = remote?.entries.filter(entry => !['up-to-date', 'update-available'].includes(entry.status)) ?? [];
      const exitCode = result.counts.conflict > 0
        ? ExitCode.CONFLICT
        : (result.counts.missing > 0 || result.counts.stale > 0 || remoteProblems.length > 0)
          ? ExitCode.GENERAL_ERROR
          : ExitCode.SUCCESS;

      const errors = [
        ...result.entries
          .filter(e => e.status !== 'ok')
          .map(e => ({
            code: e.status === 'conflict' ? 'TARGET_CONFLICT' : 'DOCTOR_FAILED',
            message: `${e.tool}/${e.subtype} ${e.alias} (${e.scope}) is ${e.status}`,
            path: e.targetPath,
            entry: e.alias,
          })),
        ...remoteProblems.map(r => ({
          code: 'GIT_ERROR',
          message: `Repository ${r.repoName || r.repoUrl}: ${r.status}${r.message ? ' - ' + r.message : ''}`,
        })),
      ];

      if (useJson) {
        emitJson({
          ok: exitCode === ExitCode.SUCCESS,
          command: 'doctor',
          exitCode,
          ...result,
          ...(remote ? { repositories: remote } : {}),
          errors,
        });
      } else if (result.entries.length === 0) {
        console.log(chalk.yellow('No configured entries found.'));
      } else {
        const problems = result.entries.filter(e => e.status !== 'ok');
        if (problems.length === 0) {
          console.log(chalk.green(`All ${result.entries.length} entries are healthy.`));
        } else {
          console.log(chalk.bold(`${problems.length} of ${result.entries.length} entries need attention:\n`));
          for (const entry of problems) {
            const label =
              entry.status === 'missing' ? chalk.yellow('missing ') :
              entry.status === 'conflict' ? chalk.red('conflict') :
              chalk.yellow('stale   ');
            const scope = entry.scope === 'user' ? ' (user)' : '';
            console.log(`  ${label}  ${entry.tool}/${entry.subtype} ${entry.alias}${scope} -> ${entry.targetPath}`);
          }
          console.log(chalk.gray('\nmissing: run "ais install" (or "ais install -g" for user entries) to relink.'));
          console.log(chalk.gray('conflict: a real file/dir sits where a symlink should be — resolve manually before installing.'));
          console.log(chalk.gray('stale: the symlink points to something other than the current repo source, or the source repo isn\'t available to verify.'));
        }
      }

      if (remote && !useJson) {
        console.log(chalk.bold('\nRepository recoverability:'));
        for (const entry of remote.entries) {
          console.log(`  - ${entry.repoName || entry.repoUrl}: ${formatCheckStatus(entry.status)}${entry.message ? ` - ${entry.message}` : ''}`);
        }
      }

      if (exitCode !== ExitCode.SUCCESS) {
        exitWithCode(exitCode);
      }
    } catch (error: any) {
      const code = emitCommandError('doctor', error, { json: useJson });
      exitWithCode(code);
    }
  });

program
  .command('update')
  .description('Update repositories used by current config and reinstall entries')
  .option('-g, --global', 'Update repositories from user config')
  .option('-u, --user', 'Alias for --global')
  .option('--dry-run', 'Preview updates without pulling repositories')
  .option('--json', 'Output results as JSON')
  .action(async (cmdOptions: { global?: boolean; user?: boolean; dryRun?: boolean; json?: boolean }) => {
    const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
    try {
      const opts = program.opts();
      const run = () => updateRepositories({
        projectPath: process.cwd(),
        user: Boolean(cmdOptions.global || cmdOptions.user),
        dryRun: cmdOptions.dryRun,
        target: opts.target
      });
      const result = useJson ? await runWithStderrLogs(run) : await run();
      const exitCode = result.failed > 0 ? ExitCode.GIT_ERROR : ExitCode.SUCCESS;

      if (useJson) {
        emitJson({
          ok: exitCode === ExitCode.SUCCESS,
          command: 'update',
          changed: result.updated > 0,
          exitCode,
          ...result,
          errors: result.entries
            .filter(e => e.action === 'error')
            .map(e => ({ code: 'GIT_ERROR', entry: e.repoName || e.repoUrl, message: e.message || 'Update failed' })),
        });
        if (exitCode !== ExitCode.SUCCESS) exitWithCode(exitCode);
        return;
      }

      if (result.total === 0) {
        console.log(chalk.yellow('No repository references found in the selected config.'));
        return;
      }

      console.log(chalk.bold(`${result.dryRun ? '[DRY RUN] ' : ''}Repository update (${result.scope} scope):`));
      for (const entry of result.entries) {
        const name = entry.repoName || entry.repoUrl;
        const detail = entry.message ? chalk.gray(` - ${entry.message}`) : '';
        const commitChange = entry.beforeCommit || entry.afterCommit
          ? chalk.gray(` (${entry.beforeCommit || '-'} -> ${entry.afterCommit || '-'})`)
          : '';
        const actionColor =
          entry.action === 'updated'
            ? chalk.green(entry.action)
            : entry.action === 'error'
              ? chalk.red(entry.action)
              : entry.action === 'would-update' || entry.action === 'would-clone'
                ? chalk.yellow(entry.action)
                : chalk.gray(entry.action);
        console.log(`  - ${chalk.cyan(name)}: ${actionColor}${commitChange}${detail}`);
      }

      console.log(chalk.bold('\nSummary:'));
      console.log(`  Updated: ${chalk.green(String(result.updated))}`);
      console.log(`  Unchanged: ${chalk.gray(String(result.unchanged))}`);
      console.log(`  Failed: ${result.failed > 0 ? chalk.red(String(result.failed)) : chalk.gray('0')}`);
      if (!result.dryRun) {
        console.log(`  Reinstalled entries: ${result.reinstalled ? chalk.green('yes') : chalk.yellow('no')}`);
      }

      if (exitCode !== ExitCode.SUCCESS) {
        exitWithCode(exitCode);
      }
    } catch (error: any) {
      const code = emitCommandError('update', error, { json: useJson });
      exitWithCode(code);
    }
  });

program
  .command('init [name]')
  .description('Initialize an ai-rules-sync repository template (idempotent)')
  .option('-f, --force', 'Overwrite existing ai-rules-sync.json')
  .option('--no-dirs', 'Do not create default source directories')
  .option('--only <tools...>', 'Only include specified tools (e.g. claude codex cursor)')
  .option('--exclude <tools...>', 'Exclude specified tools')
  .option('--dry-run', 'Preview changes without creating files or directories')
  .option('--json', 'Output results as JSON')
  .action(async (name: string | undefined, cmdOptions: { force?: boolean; dirs?: boolean; only?: string[]; exclude?: string[]; dryRun?: boolean; json?: boolean }) => {
    const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
    try {
      const result = await initRulesRepository({
        cwd: process.cwd(),
        name,
        force: cmdOptions.force,
        createDirs: cmdOptions.dirs,
        dryRun: cmdOptions.dryRun,
        only: cmdOptions.only,
        exclude: cmdOptions.exclude
      });

      if (useJson) {
        emitJson({
          ok: true,
          command: 'init',
          exitCode: ExitCode.SUCCESS,
          ...result,
          errors: [],
        });
        return;
      }

      const prefix = result.dryRun ? '[DRY RUN] ' : '';
      if (!result.changed) {
        console.log(chalk.gray(`${prefix}Repository template at ${result.projectPath} is already up-to-date.`));
        return;
      }
      console.log(chalk.green(`${prefix}${result.dryRun ? 'Would initialize' : 'Initialized'} repository template at ${result.projectPath}`));
      console.log(chalk.gray(`Config: ${result.configPath}`));
      if (result.createdDirectories.length > 0) {
        console.log(chalk.gray(`${result.dryRun ? 'Would create' : 'Created'} ${result.createdDirectories.length} source directories.`));
      } else {
        console.log(chalk.gray('No source directories created.'));
      }
    } catch (error: any) {
      const code = emitCommandError('init', error, { json: useJson });
      exitWithCode(code);
    }
  });

// ============ Install command ============
program
  .command('install')
  .description('Install all entries from config (project scope by default)')
  .option('-g, --global', 'Install all user config entries (~/.config/ai-rules-sync/user.json)')
  .option('-u, --user', 'Alias for --global')
  .option('--link-mode <mode>', 'Link strategy: auto, symlink, junction, hardlink, or copy')
  .option('--dry-run', 'Preview changes without applying')
  .option('--json', 'Output results as JSON')
  .action(async (cmdOptions: { global?: boolean; user?: boolean; linkMode?: string; dryRun?: boolean; json?: boolean }) => {
    const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
    try {
      const linkMode = parseLinkModeOption(cmdOptions.linkMode);
      const isGlobal = Boolean(cmdOptions.global || cmdOptions.user);

      if (isGlobal) {
        const { report } = useJson
          ? await runWithStderrLogs(() => installAllUserEntries(adapterRegistry.all(), { dryRun: cmdOptions.dryRun, linkMode }))
          : await installAllUserEntries(adapterRegistry.all(), { dryRun: cmdOptions.dryRun, linkMode });
        const counts = collectToolCounts(await getUserProjectConfig());
        const exitCode = report.conflicts.length > 0 ? ExitCode.CONFLICT : ExitCode.SUCCESS;

        if (useJson) {
          emitJson({
            ok: exitCode === ExitCode.SUCCESS,
            command: 'install',
            scope: 'user',
            dryRun: Boolean(cmdOptions.dryRun),
            changed: report.linked > 0,
            exitCode,
            totalEntries: counts.total,
            perTool: counts.perTool,
            linked: report.linked,
            noop: report.noop,
            conflicts: report.conflicts,
            skipped: report.skipped,
            actions: report.actions,
            errors: report.conflicts.map(c => ({
              code: 'TARGET_CONFLICT',
              message: c.error,
              path: c.targetPath,
              entry: c.alias,
            })),
          });
        }
        if (exitCode !== ExitCode.SUCCESS) exitWithCode(exitCode);
        return;
      }

      const projectPath = process.cwd();
      const report = useJson
        ? await runWithStderrLogs(() => installEntriesForTool(adapterRegistry.all(), projectPath, { dryRun: cmdOptions.dryRun, linkMode }))
        : await installEntriesForTool(adapterRegistry.all(), projectPath, { dryRun: cmdOptions.dryRun, linkMode });
      const counts = collectToolCounts(await getCombinedProjectConfig(projectPath));
      const exitCode = report.conflicts.length > 0 ? ExitCode.CONFLICT : ExitCode.SUCCESS;

      if (useJson) {
        emitJson({
          ok: exitCode === ExitCode.SUCCESS,
          command: 'install',
          scope: 'project',
          dryRun: Boolean(cmdOptions.dryRun),
          changed: report.linked > 0,
          exitCode,
          totalEntries: counts.total,
          perTool: counts.perTool,
          linked: report.linked,
          noop: report.noop,
          conflicts: report.conflicts,
          skipped: report.skipped,
          actions: report.actions,
          errors: report.conflicts.map(c => ({
            code: 'TARGET_CONFLICT',
            message: c.error,
            path: c.targetPath,
            entry: c.alias,
          })),
        });
      }
      if (exitCode !== ExitCode.SUCCESS) exitWithCode(exitCode);
    } catch (error: any) {
      const code = emitCommandError('install', error, { json: useJson });
      exitWithCode(code);
    }
  });

// Top-level add-all command
program
  .command('add-all')
  .description('Discover and install all configurations from rules repository')
  .option('--tools <tools>', `Filter by tools (comma-separated): ${sortedToolCliNames.join(',')}`)
  .option('--adapters <adapters>', 'Filter by adapter names (comma-separated)')
  .option('--dry-run', 'Preview without making changes')
  .option('-f, --force', 'Overwrite existing entries')
  .option('-i, --interactive', 'Prompt for each entry (requires TTY)')
  .option('-l, --local', 'Add to ai-rules-sync.local.json')
  .option('--skip-existing', 'Skip entries already in config')
  .option('--quiet', 'Minimal output')
  .option('--json', 'Output results as JSON')
  .option('-s, --source-dir <path>', 'Custom source directory in format tool.subtype=path (can be repeated)', collect)
  .action(async (options) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      const projectPath = process.cwd();
      const opts = program.opts();
      const currentRepo = await getTargetRepo(opts);

      let sourceDirOverrides: ReturnType<typeof parseSourceDirParams> | undefined;
      if (options.sourceDir && options.sourceDir.length > 0) {
        try {
          sourceDirOverrides = parseSourceDirParams(options.sourceDir);
        } catch (error: any) {
          throw new CliError(`Error parsing --source-dir: ${error.message}`, {
            code: 'INVALID_USAGE',
            exitCode: ExitCode.INVALID_USAGE,
          });
        }
      }

      const run = () => handleAddAll(
        projectPath,
        currentRepo,
        adapterRegistry,
        {
          target: opts.target,
          tools: parseCsvOption(options.tools),
          adapters: parseCsvOption(options.adapters),
          dryRun: options.dryRun,
          force: options.force,
          interactive: options.interactive,
          isLocal: options.local,
          skipExisting: options.skipExisting,
          quiet: useJson ? true : options.quiet,
          sourceDirOverrides
        }
      );

      const result = useJson ? await runWithStderrLogs(run) : await run();
      const exitCode = result.errors.length > 0
        ? ExitCode.GENERAL_ERROR
        : result.conflicts.length > 0
          ? ExitCode.CONFLICT
          : ExitCode.SUCCESS;

      if (useJson) {
        emitJson({
          ok: exitCode === ExitCode.SUCCESS,
          command: 'add-all',
          dryRun: Boolean(options.dryRun),
          changed: result.installed > 0,
          exitCode,
          installed: result.installed,
          skipped: result.skipped,
          conflicts: result.conflicts,
          actions: result.actions,
          errors: [
            ...result.conflicts.map(c => ({ code: 'TARGET_CONFLICT', message: c.error, path: c.targetPath, entry: c.entry })),
            ...result.errors.map(e => ({ code: 'RUNTIME_ERROR', message: e.error, entry: e.entry })),
          ],
        });
      } else if (!options.quiet) {
        console.log(chalk.bold('\nSummary:'));
        console.log(chalk.green(`  Installed: ${result.installed}`));
        if (result.skipped > 0) {
          console.log(chalk.yellow(`  Skipped: ${result.skipped}`));
        }
        if (result.conflicts.length > 0) {
          console.log(chalk.red(`  Conflicts: ${result.conflicts.length}`));
          result.conflicts.forEach(c => console.log(chalk.red(`    - ${c.entry}: ${c.error}`)));
        }
        if (result.errors.length > 0) {
          console.log(chalk.red(`  Errors: ${result.errors.length}`));
          result.errors.forEach(e => {
            console.log(chalk.red(`    - ${e.entry}: ${e.error}`));
          });
        }
      }

      if (exitCode !== ExitCode.SUCCESS) {
        exitWithCode(exitCode);
      }
    } catch (error: any) {
      const code = emitCommandError('add-all', error, { json: useJson });
      exitWithCode(code);
    }
  });

// Top-level import command (auto-detect)
program
  .command('import <name>')
  .description('Import an existing file/directory to rules repository (auto-detects tool)')
  .option('-l, --local', 'Add to ai-rules-sync.local.json (private)')
  .option('-m, --message <message>', 'Custom git commit message')
  .option('-f, --force', 'Overwrite if entry already exists in repository')
  .option('-p, --push', 'Push to remote repository after commit')
  .option('--link-mode <mode>', 'Link strategy: auto, symlink, junction, hardlink, or copy')
  .option('--dry-run', 'Preview changes without applying')
  .option('--json', 'Output result as JSON')
  .action(async (name, options) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      const linkMode = parseLinkModeOption(options.linkMode);
      const projectPath = process.cwd();
      const opts = program.opts();
      const currentRepo = await getTargetRepo(opts);

      const allAdapters = adapterRegistry.all();
      let foundAdapter = null;

      for (const adapter of allAdapters) {
        const targetPath = path.join(projectPath, adapter.targetDir, name);
        if (await fs.pathExists(targetPath)) {
          foundAdapter = adapter;
          break;
        }
      }

      if (!foundAdapter) {
        throw new CliError(`Entry "${name}" not found in any known location. Try: ais <tool> <subtype> import ${name}`, {
          code: 'ENTRY_NOT_FOUND',
          exitCode: ExitCode.GENERAL_ERROR,
          next: [`ais cursor rules import ${name}`],
        });
      }

      const ctx = { projectPath, repo: currentRepo, isLocal: options.local || false };

      if (useJson && options.dryRun) {
        const preview = await previewImport(foundAdapter, ctx, name, options);
        if (preview.sourceIsSymlink) {
          throw new CliError(`Entry "${name}" is already a symlink (already managed by ai-rules-sync)`, {
            code: 'TARGET_CONFLICT',
            exitCode: ExitCode.CONFLICT,
            path: preview.sourcePath,
          });
        }
        if (preview.destinationExists && !options.force) {
          throw new CliError(`Entry "${name}" already exists in rules repository at ${preview.destinationPath}. Use --force to overwrite.`, {
            code: 'IMPORT_CONFLICT',
            exitCode: ExitCode.CONFLICT,
            path: preview.destinationPath,
          });
        }
        emitJson({
          ok: true,
          command: 'import',
          dryRun: true,
          changed: true,
          exitCode: ExitCode.SUCCESS,
          tool: foundAdapter.tool,
          subtype: foundAdapter.subtype,
          name,
          preview,
          actions: [
            { op: 'commit', tool: foundAdapter.tool, subtype: foundAdapter.subtype, entry: name, sourcePath: preview.sourcePath, targetPath: preview.destinationPath, status: 'will-do' },
          ],
          errors: [],
        });
        return;
      }

      if (!useJson) {
        console.log(chalk.gray(`Detected ${foundAdapter.tool} ${foundAdapter.subtype}: ${name}`));
      }
      const run = () => handleImport(foundAdapter, ctx, name, { ...options, linkMode });
      if (useJson) await runWithStderrLogs(run);
      else await run();

      if (useJson) {
        emitJson({
          ok: true,
          command: 'import',
          dryRun: Boolean(options.dryRun),
          changed: !options.dryRun,
          exitCode: ExitCode.SUCCESS,
          tool: foundAdapter.tool,
          subtype: foundAdapter.subtype,
          name,
          errors: [],
        });
      }
    } catch (error: any) {
      const code = emitCommandError('import', error, { json: useJson });
      exitWithCode(code);
    }
  });

// ============ Self-describing schema command ============
const schemaCmd = program
  .command('schema [command...]')
  .description('Output machine-readable JSON schema for CLI commands and options')
  .option('--json', 'Output as JSON (default)')
  .action((commandParts: string[] | undefined) => {
    const schema = buildCliSchema(program, versionInfo.projectVersion, commandParts && commandParts.length > 0 ? commandParts : undefined);
    if (schema.ok === false) {
      const code = emitCommandError('schema', new CliError(String(schema.error), {
        code: 'INVALID_USAGE',
        exitCode: ExitCode.INVALID_USAGE,
        hint: 'Run "ais schema" without arguments to list all commands.',
        next: ['ais schema'],
      }), { json: true });
      exitWithCode(code);
    }
    emitJson(schema);
  });

schemaCmd
  .command('config [kind]')
  .description('Output JSON Schema (Draft 2020-12) for AIS config files: project, user, global, repo')
  .option('--json', 'Output as JSON (default)')
  .action((kind?: string) => {
    const validKinds: ConfigSchemaKind[] = ['project', 'user', 'global', 'repo'];
    if (kind && !validKinds.includes(kind as ConfigSchemaKind)) {
      const code = emitCommandError('schema.config', new CliError(`Unknown config schema kind "${kind}". Expected one of: ${validKinds.join(', ')}.`, {
        code: 'INVALID_USAGE',
        exitCode: ExitCode.INVALID_USAGE,
        next: ['ais schema config project'],
      }), { json: true });
      exitWithCode(code);
    }
    emitJson(buildConfigSchema(kind as ConfigSchemaKind | undefined));
  });

// ============ Agent SKILL.md command ============
program
  .command('skill')
  .description('Output or install the bundled SKILL.md for AI coding agents')
  .option('--install <dir>', 'Install SKILL.md into the specified directory (idempotent)')
  .option('--dry-run', 'Preview installation without writing files')
  .option('--json', 'Output result as JSON')
  .action(async (cmdOptions: { install?: string; dryRun?: boolean; json?: boolean }) => {
    const useJson = Boolean(cmdOptions.json || program.opts().json || isJsonMode());
    try {
      if (cmdOptions.install) {
        const res = await installBundledSkill(cmdOptions.install, { dryRun: cmdOptions.dryRun });
        if (useJson) {
          emitJson({
            ok: true,
            command: 'skill',
            exitCode: ExitCode.SUCCESS,
            ...res,
            actions: [{
              op: 'write-config',
              targetPath: res.targetPath,
              status: res.changed ? (res.dryRun ? 'will-do' : 'done') : 'noop',
              ...(res.changed ? {} : { reason: 'already-up-to-date' }),
            }],
            errors: [],
          });
        } else {
          const prefix = res.dryRun ? '[DRY RUN] ' : '';
          console.log(res.changed
            ? chalk.green(`${prefix}${res.dryRun ? 'Would install' : 'Installed'} SKILL.md to ${res.targetPath}`)
            : chalk.gray(`${prefix}SKILL.md at ${res.targetPath} is already up-to-date.`));
        }
        return;
      }

      const skill = await readBundledSkill();
      if (useJson) {
        emitJson({
          ok: true,
          command: 'skill',
          exitCode: ExitCode.SUCCESS,
          path: skill.path,
          content: skill.content,
          errors: [],
        });
      } else {
        process.stdout.write(skill.content);
      }
    } catch (error: any) {
      const code = emitCommandError('skill', error, { json: useJson });
      exitWithCode(code);
    }
  });

// ============ Tool command groups (registry-driven, sorted A-Z by CLI name) ============
const allTools = Array.from(new Set(adapterRegistry.all().map(a => a.tool)))
  .sort((a, b) => cliNameForTool(a).localeCompare(cliNameForTool(b)));
for (const tool of allTools) {
  registerToolGroup(program, tool);
}

// ============ Broadcast command groups (registry-driven, sorted A-Z) ============
registerBroadcastGroups(program);

// ============ Top-level --help: fold tool groups into one A-Z index line ============
const toolCliNames = new Set(allTools.map(cliNameForTool));
program.configureHelp({
  visibleCommands: (cmd) =>
    new Help()
      .visibleCommands(cmd)
      .filter(c => !toolCliNames.has(c.name()) && c.name() !== '_complete')
      .sort((a, b) => a.name().localeCompare(b.name()))
});
program.addHelpText('after', () =>
  `\nTools (A-Z): ${[...toolCliNames].sort((a, b) => a.localeCompare(b)).join(', ')} (ais <tool> --help for details)\n` +
  `Agent introspection: ais schema | ais --help --json | ais skill\n`
);

// ============ Git command ============
program
  .command('git')
  .description('Run git commands in the rules repository')
  .passThroughOptions()
  .allowUnknownOption(true)
  .allowExcessArguments(true)
  .argument('<args...>', 'Git command arguments')
  .action(async (args: string[]) => {
    const useJson = Boolean(program.opts().json || isJsonMode());
    try {
      const opts = program.opts();
      const currentRepo = await getTargetRepo(opts);
      if (useJson) {
        const gitArgs = args.filter(a => a !== '--json');
        const res = await runGitCapture(gitArgs, currentRepo.path);
        const ok = res.exitCode === 0;
        emitJson({
          ok,
          command: 'git',
          exitCode: ok ? ExitCode.SUCCESS : res.exitCode,
          stdout: res.stdout,
          stderr: res.stderr,
          errors: ok ? [] : [{
            code: /auth|username|terminal prompts|publickey/i.test(res.stderr) ? 'GIT_AUTH_ERROR' : 'GIT_ERROR',
            message: res.stderr.trim() || `git ${gitArgs.join(' ')} exited with code ${res.exitCode}`,
          }],
        });
        if (!ok) exitWithCode(ExitCode.GIT_ERROR);
        return;
      }
      await runGitCommand(args, currentRepo.path);
    } catch (error: any) {
      const code = emitCommandError('git', error, { json: useJson });
      exitWithCode(code);
    }
  });

// ============ Internal _complete command ============
program
  .command('_complete', { hidden: true })
  .argument('<type>', `Type of completion: ${adapterRegistry.all().map(adapter => adapter.name).join(', ')}`)
  .description('Internal command for shell completion')
  .action(async (type: string) => {
    try {
      const config = await getConfig();
      const currentRepo = config.currentRepo ? config.repos?.[config.currentRepo] : undefined;

      if (!currentRepo) {
        exitWithCode(0);
      }

      const repoDir = currentRepo.path;
      if (!await fs.pathExists(repoDir)) {
        exitWithCode(0);
      }

      const repoConfig = await getRepoSourceConfig(repoDir);
      const adapter = resolveCompletionAdapter(type);
      if (!adapter) {
        exitWithCode(0);
      }

      const sourceDir = getSourceDir(repoConfig, adapter.tool, adapter.subtype, adapter.defaultSourceDir);
      const fullPath = path.join(repoDir, sourceDir);
      if (!await fs.pathExists(fullPath)) {
        exitWithCode(0);
      }

      const items = await fs.readdir(fullPath);
      for (const item of items.sort((a, b) => a.localeCompare(b))) {
        if (!item.startsWith('.')) {
          console.log(item);
        }
      }
    } catch {
      exitWithCode(0);
    }
  });

// ============ Completion command group ============
const completionCmd = program
  .command('completion')
  .argument('[shell]', 'Shell type: bash, zsh, fish')
  .description('Output shell completion script')
  .action(async (shell?: string) => {
    const useJson = Boolean(program.opts().json || isJsonMode());
    try {
      if (!shell) {
        throw new CliError('Please specify a shell type: bash, zsh, or fish', {
          code: 'INVALID_USAGE',
          exitCode: ExitCode.INVALID_USAGE,
          next: ['ais completion bash', 'ais completion zsh', 'ais completion fish'],
        });
      }

      if (shell !== 'bash' && shell !== 'zsh' && shell !== 'fish') {
        throw new CliError(`Unknown shell: ${shell}. Supported: bash, zsh, fish`, {
          code: 'INVALID_USAGE',
          exitCode: ExitCode.INVALID_USAGE,
        });
      }

      const script = getCompletionScript(shell);
      if (useJson) {
        emitJson({ ok: true, command: 'completion', exitCode: ExitCode.SUCCESS, shell, script, errors: [] });
      } else {
        console.log(script);
      }
    } catch (error: any) {
      const code = emitCommandError('completion', error, { json: useJson });
      exitWithCode(code);
    }
  });

completionCmd
  .command('install')
  .description('Install shell completion to your shell config file')
  .option('-f, --force', 'Force reinstall even if already installed')
  .option('--json', 'Output result as JSON')
  .action(async (options: { force?: boolean; json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      if (useJson) {
        await runWithStderrLogs(() => forceInstallCompletion(options.force || false));
        emitJson({ ok: true, command: 'completion.install', exitCode: ExitCode.SUCCESS, errors: [] });
      } else {
        await forceInstallCompletion(options.force || false);
      }
    } catch (error: any) {
      const code = emitCommandError('completion.install', error, { json: useJson });
      exitWithCode(code);
    }
  });

// ============ Config command group ============
const configCmd = program
  .command('config')
  .description('Manage repository, profile, and user configuration');

const configRepo = configCmd
  .command('repo')
  .description('Manage repository settings');

configRepo
  .command('set-source <repoName> <toolSubtype> <path>')
  .description('Set custom source directory for a repository (format: tool.subtype, e.g., cursor.rules)')
  .option('--json', 'Output result as JSON')
  .action(async (repoName: string, toolSubtype: string, sourcePath: string, options: { json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await setRepoSourceDir(repoName, toolSubtype, sourcePath, { json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.repo.set-source', error, { json: useJson });
      exitWithCode(code);
    }
  });

configRepo
  .command('clear-source <repoName> [toolSubtype]')
  .description('Clear source directory configuration (if toolSubtype omitted, clears all)')
  .option('--json', 'Output result as JSON')
  .action(async (repoName: string, toolSubtype: string | undefined, options: { json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await clearRepoSourceDir(repoName, toolSubtype, { json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.repo.clear-source', error, { json: useJson });
      exitWithCode(code);
    }
  });

configRepo
  .command('show <repoName>')
  .description('Show repository configuration')
  .option('--json', 'Output configuration as JSON')
  .action(async (repoName: string, options: { json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await showRepoConfig(repoName, { json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.repo.show', error, { json: useJson });
      exitWithCode(code);
    }
  });

configRepo
  .command('list')
  .alias('ls')
  .description('List all repositories')
  .option('--json', 'Output repositories as JSON')
  .action(async (options: { json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await listRepos({ json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.repo.list', error, { json: useJson });
      exitWithCode(code);
    }
  });

configRepo
  .command('remove <repoName>')
  .alias('rm')
  .description('Remove a repository from AIS config without deleting local files')
  .option('--dry-run', 'Preview without changing config')
  .option('--json', 'Output result as JSON')
  .action(async (repoName: string, options: { dryRun?: boolean; json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await removeRepoConfig(repoName, { dryRun: options.dryRun, json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.repo.remove', error, { json: useJson });
      exitWithCode(code);
    }
  });

configRepo
  .command('prune')
  .description('Remove missing, temporary, and duplicate repository entries from AIS config')
  .option('--dry-run', 'Preview without changing config')
  .option('--json', 'Output result as JSON')
  .action(async (options: { dryRun?: boolean; json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await pruneRepoConfigs({ dryRun: options.dryRun, json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.repo.prune', error, { json: useJson });
      exitWithCode(code);
    }
  });

const configProfile = configCmd
  .command('profile')
  .description('Manage named tool profiles for broadcast commands');

configProfile
  .command('set <name>')
  .description('Create or replace a tool profile')
  .requiredOption('--tools <tools>', 'Comma-separated tool names')
  .option('--json', 'Output result as JSON')
  .action(async (name: string, options: { tools: string; json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      const tools = parseCsvOption(options.tools) ?? [];
      const unknown = tools.filter(tool => !resolveToolByCliName(tool));
      if (unknown.length > 0) {
        throw new CliError(`Unknown tools: ${unknown.join(', ')}.`, {
          code: 'UNKNOWN_TOOL',
          exitCode: ExitCode.INVALID_USAGE,
          hint: `Supported tools: ${sortedToolCliNames.join(', ')}`,
        });
      }
      await setProfile(name, tools, { json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.profile.set', error, { json: useJson });
      exitWithCode(code);
    }
  });

configProfile
  .command('remove <name>')
  .alias('rm')
  .description('Remove a tool profile')
  .option('--json', 'Output result as JSON')
  .action(async (name: string, options: { json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await removeProfile(name, { json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.profile.remove', error, { json: useJson });
      exitWithCode(code);
    }
  });

configProfile
  .command('list')
  .alias('ls')
  .description('List tool profiles')
  .option('--json', 'Output profiles as JSON')
  .action(async (options: { json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await listProfiles({ json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.profile.list', error, { json: useJson });
      exitWithCode(code);
    }
  });

const configUser = configCmd
  .command('user')
  .description('Manage user config path (~/.config/ai-rules-sync/user.json)');

configUser
  .command('show')
  .description('Show current user config path')
  .option('--json', 'Output result as JSON')
  .action(async (options: { json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await handleUserConfigShow({ json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.user.show', error, { json: useJson });
      exitWithCode(code);
    }
  });

configUser
  .command('set <path>')
  .description('Set custom user config path (supports ~ for home dir)')
  .option('--json', 'Output result as JSON')
  .action(async (customPath: string, options: { json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await handleUserConfigSet(customPath, { json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.user.set', error, { json: useJson });
      exitWithCode(code);
    }
  });

configUser
  .command('reset')
  .description('Reset user config path to default')
  .option('--json', 'Output result as JSON')
  .action(async (options: { json?: boolean }) => {
    const useJson = Boolean(options.json || program.opts().json || isJsonMode());
    try {
      await handleUserConfigReset({ json: useJson });
    } catch (error: any) {
      const code = emitCommandError('config.user.reset', error, { json: useJson });
      exitWithCode(code);
    }
  });

// ============ Commander error handling for semantic exit code 2 & JSON errors ============
program.exitOverride();
if (isJsonMode()) {
  program.configureOutput({
    writeErr: () => {},
  });
}

// ============ Run CLI ============
async function main(): Promise<number> {
  // Only intercept top-level -v / --version (argv[2]) so subcommands like
  // `ais git commit -v` or `ais git log --version` pass through to git cleanly.
  if (process.argv.length >= 3 && (process.argv[2] === '-v' || process.argv[2] === '--version')) {
    if (process.argv.includes('--json')) {
      emitJson({
        ok: true,
        command: 'version',
        exitCode: ExitCode.SUCCESS,
        version: versionInfo.projectVersion,
        linkanyVersion: versionInfo.linkanyVersion,
        errors: [],
      });
    } else {
      const output = await getFormattedVersion();
      console.log(output);
    }
    return ExitCode.SUCCESS;
  }

  const rawArgs = process.argv.slice(2);

  // Support `ais --help --json` (and `ais <subcommand> --help --json`) as schema alias
  if (rawArgs.includes('--json') && (rawArgs.includes('--help') || rawArgs.includes('-h'))) {
    const cmdSegments = rawArgs.filter(arg => !arg.startsWith('-'));
    const schema = buildCliSchema(program, versionInfo.projectVersion, cmdSegments.length > 0 ? cmdSegments : undefined);
    if (schema.ok === false) {
      return emitCommandError('help', new CliError(String(schema.error), {
        code: 'INVALID_USAGE',
        exitCode: ExitCode.INVALID_USAGE,
      }), { json: true });
    }
    emitJson(schema);
    return ExitCode.SUCCESS;
  }

  // Never block on first-run completion prompt for introspection/help/non-interactive/JSON runs
  const skipCompletion =
    rawArgs.includes('--help') ||
    rawArgs.includes('-h') ||
    rawArgs[0] === 'schema' ||
    rawArgs[0] === 'skill' ||
    rawArgs[0] === '_complete' ||
    rawArgs[0] === 'completion';

  if (!skipCompletion) {
    await checkAndPromptCompletion();
  }

  try {
    await program.parseAsync(process.argv);
    return ExitCode.SUCCESS;
  } catch (error: any) {
    if (error instanceof CliExitSignal) {
      return error.exitCode;
    }
    if (error?.code === 'commander.helpDisplayed' || error?.code === 'commander.version') {
      return ExitCode.SUCCESS;
    }
    return emitCommandError('cli', error, { json: isJsonMode() });
  }
}

const finalExitCode = await main();
if (finalExitCode !== ExitCode.SUCCESS) {
  process.exit(finalExitCode);
}
