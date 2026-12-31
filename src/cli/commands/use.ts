import type { Command } from 'commander';
import chalk from 'chalk';
import path from 'path';
import fs from 'fs-extra';
import { getConfig, setConfig, getReposBaseDir, type RepoConfig } from '../../config.js';
import { cloneOrUpdateRepo, getRemoteUrl } from '../../git.js';
import { isLocalPath, resolveLocalPath } from '../../utils.js';
import { parseSourceDirParams } from '../source-dir-parser.js';
import { CliError, ExitCode } from '../../errors.js';
import { isJsonMode } from '../../runtime.js';
import { emitCommandError, emitJson, runWithStderrLogs } from '../output.js';
import { exitWithCode } from '../runner.js';
import { collect } from './helpers.js';

export function registerUseCommand(program: Command): void {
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

}
