import path from 'path';
import chalk from 'chalk';
import fs from 'fs-extra';
import type { SyncAdapter } from '../../adapters/types.js';
import type { LinkMode } from '../../dotany/types.js';
import { addIgnoreEntry } from '../../utils.js';
import { importEntry, type ImportOptions } from '../../sync-engine.js';
import { getCombinedProjectConfig, getRepoSourceConfig, getSourceDir, getTargetDir } from '../../project-config.js';
import { getLogger } from '../../logger.js';
import { isJsonMode } from '../../runtime.js';
import { pluginRegistry } from '../../plugins/index.js';
import type { CommandContext } from './context.js';


export interface ImportPreviewResult {
  sourcePath: string;
  sourceExists: boolean;
  sourceIsSymlink: boolean;
  destinationPath: string;
  destinationExists: boolean;
  configFileName: string;
  commitMessage: string;
}


/**
 * Options for import command
 */
export interface ImportCommandOptions {
  local?: boolean;
  message?: string;
  force?: boolean;
  push?: boolean;
  dryRun?: boolean;
  linkMode?: LinkMode;
}

export async function previewImport(
  adapter: SyncAdapter,
  ctx: CommandContext,
  name: string,
  options: ImportCommandOptions
): Promise<ImportPreviewResult> {
  const absoluteProjectPath = path.resolve(ctx.projectPath);
  const projectConfig = await getCombinedProjectConfig(ctx.projectPath);
  const targetDirPath = getTargetDir(
    projectConfig,
    adapter.tool,
    adapter.subtype,
    name,
    adapter.targetDir
  );

  const sourcePath = path.join(absoluteProjectPath, targetDirPath, name);
  let sourceExists = false;
  let sourceIsSymlink = false;

  if (await fs.pathExists(sourcePath)) {
    sourceExists = true;
    const stats = await fs.lstat(sourcePath);
    sourceIsSymlink = stats.isSymbolicLink();
  }

  const repoConfig = await getRepoSourceConfig(ctx.repo.path);
  const sourceDir = getSourceDir(repoConfig, adapter.tool, adapter.subtype, adapter.defaultSourceDir);
  const destinationPath = path.join(ctx.repo.path, sourceDir, name);
  const destinationExists = await fs.pathExists(destinationPath);

  return {
    sourcePath,
    sourceExists,
    sourceIsSymlink,
    destinationPath,
    destinationExists,
    configFileName: ctx.isLocal ? 'ai-rules-sync.local.json' : 'ai-rules-sync.json',
    commitMessage: options.message || `Import ${adapter.tool} ${adapter.subtype}: ${name}`
  };
}

/**
 * Generic import command handler - works with any adapter
 */
export async function handleImport(
  adapter: SyncAdapter,
  ctx: CommandContext,
  name: string,
  options: ImportCommandOptions
): Promise<void> {
  const hookBase = {
    command: 'import' as const,
    cwd: ctx.projectPath,
    userMode: Boolean(ctx.user),
    dryRun: Boolean(options.dryRun),
    jsonMode: isJsonMode(),
    tool: adapter.tool,
    subtype: adapter.subtype,
    targetDir: adapter.targetDir,
    args: { name, isLocal: ctx.isLocal, force: options.force, push: options.push, linkMode: options.linkMode },
    logger: getLogger(),
  };
  await pluginRegistry.runBeforeHook('beforeImport', { ...hookBase, phase: 'before' });
  console.log(chalk.gray(`Using repository: ${chalk.cyan(ctx.repo.name)} (${ctx.repo.url})`));

  if (options.dryRun) {
    const preview = await previewImport(adapter, ctx, name, options);
    console.log(chalk.bold(`[DRY RUN] Import ${adapter.tool} ${adapter.subtype} "${name}"`));
    if (!preview.sourceExists) {
      throw new Error(`Entry "${name}" not found in project at ${preview.sourcePath}`);
    }
    if (preview.sourceIsSymlink) {
      throw new Error(`Entry "${name}" is already a symlink (already managed by ai-rules-sync)`);
    }

    console.log(chalk.gray(`  Copy: ${preview.sourcePath} -> ${preview.destinationPath}`));
    if (preview.destinationExists && !options.force) {
      throw new Error(`Entry "${name}" already exists in rules repository at ${preview.destinationPath}. Use --force to overwrite.`);
    }
    if (preview.destinationExists && options.force) {
      console.log(chalk.gray('  Destination exists and would be overwritten (--force).'));
    }
    console.log(chalk.gray(`  Git commit message: ${preview.commitMessage}`));
    if (options.push) {
      console.log(chalk.gray('  Git push: enabled'));
    }
    console.log(chalk.gray(`  Config update: ${preview.configFileName}`));
    await pluginRegistry.runAfterHook('afterImport', { ...hookBase, phase: 'after', results: preview });
    return;
  }

  const importOpts: ImportOptions = {
    projectPath: ctx.projectPath,
    name,
    repo: ctx.repo,
    isLocal: ctx.isLocal,
    commitMessage: options.message,
    force: options.force,
    push: options.push,
    linkMode: options.linkMode,
  };

  const result = await importEntry(adapter, importOpts);

  // Ignore file management for the imported entry
  const relEntry = `${adapter.targetDir}/${result.targetName}`;
  if (ctx.isLocal) {
    const gitInfoExclude = path.join(ctx.projectPath, '.git', 'info', 'exclude');
    if (await fs.pathExists(path.dirname(gitInfoExclude))) {
      await fs.ensureFile(gitInfoExclude);
      if (await addIgnoreEntry(gitInfoExclude, relEntry, '# AI Rules Sync')) {
        console.log(chalk.green(`Added "${relEntry}" to .git/info/exclude.`));
      }
    }
  } else {
    const gitignorePath = path.join(ctx.projectPath, '.gitignore');
    if (await addIgnoreEntry(gitignorePath, relEntry, '# AI Rules Sync')) {
      console.log(chalk.green(`Added "${relEntry}" to .gitignore.`));
    }
  }

  // Add to config
  await adapter.addDependency(ctx.projectPath, name, ctx.repo.url, undefined, ctx.isLocal, undefined, options.linkMode);
  const configFileName = ctx.isLocal ? 'ai-rules-sync.local.json' : 'ai-rules-sync.json';
  console.log(chalk.green(`Updated ${configFileName} dependency.`));

  if (ctx.isLocal) {
    const gitignorePath = path.join(ctx.projectPath, '.gitignore');
    const added = await addIgnoreEntry(gitignorePath, 'ai-rules-sync.local.json', '# Local AI Rules Sync Config');
    if (added) {
      console.log(chalk.green(`Added "ai-rules-sync.local.json" to .gitignore.`));
    }
  }

  console.log(chalk.bold.green(`\n✓ Successfully imported "${name}"!`));
  await pluginRegistry.runAfterHook('afterImport', { ...hookBase, phase: 'after', results: result });
}

