import type { Command } from 'commander';
import chalk from 'chalk';
import path from 'path';
import fs from 'fs-extra';
import { getConfig, getConfigDir, getUserConfigPath, getUserProjectConfig } from '../../config.js';
import { getCombinedProjectConfig, getConfigSource, getRepoSourceConfig, getSourceDir } from '../../project-config.js';
import { adapterRegistry } from '../../adapters/index.js';
import { getTargetRepo } from '../../commands/helpers.js';
import type { VersionInfo } from '../../commands/version.js';
import { buildEnvironmentInfo } from '../../commands/environment.js';
import { resolveStatusRepository } from '../../commands/status.js';
import { buildSupportedSections, inspectConfigCompatibility } from '../../commands/config-compatibility.js';
import { groupSearchEntries } from '../../commands/search.js';
import { CliError, ExitCode } from '../../errors.js';
import { parseCsvOption } from '../csv-option.js';
import { discoverAllEntries } from '../../commands/add-all.js';
import { isJsonMode } from '../../runtime.js';
import { emitCommandError, emitJson } from '../output.js';
import { exitWithCode } from '../runner.js';
import { collectToolCounts } from './helpers.js';

export function registerQueryCommands(program: Command, versionInfo: VersionInfo): void {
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

}
