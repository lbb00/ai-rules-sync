import path from 'path';
import chalk from 'chalk';
import fs from 'fs-extra';
import { getUserConfigPath, getUserProjectConfig } from '../../config.js';
import type { SyncAdapter } from '../../adapters/types.js';
import { dotfile } from '../../dotany/index.js';
import { removeIgnoreEntry } from '../../utils.js';
import { getLogger } from '../../logger.js';
import { ConflictError } from '../../errors.js';
import { isJsonMode } from '../../runtime.js';
import { pluginRegistry } from '../../plugins/index.js';
import { removeUserDependency, getCombinedProjectConfig, getTargetDir, getEntryConfig, WILDCARD_TOOL, type ProjectConfig } from '../../project-config.js';


/**
 * Result of a remove operation
 */
export interface RemoveResult {
  removedFrom: string[];
}

export interface RemoveCommandOptions {
  dryRun?: boolean;
}


async function getConfigHitsForAlias(
  adapter: SyncAdapter,
  projectPath: string,
  alias: string,
  isUser: boolean
): Promise<string[]> {
  const [topLevel, subLevel] = adapter.configPath;
  const hits: string[] = [];

  if (isUser) {
    const userConfig = await getUserProjectConfig();
    const userPath = await getUserConfigPath();
    if (getEntryConfig(userConfig as ProjectConfig, topLevel, subLevel, alias)) {
      hits.push(path.basename(userPath));
    }
    return hits;
  }

  const mainPath = path.join(projectPath, 'ai-rules-sync.json');
  const localPath = path.join(projectPath, 'ai-rules-sync.local.json');

  if (await fs.pathExists(mainPath)) {
    const mainConfig = await fs.readJson(mainPath);
    const inTool = mainConfig?.[topLevel]?.[subLevel]?.[alias];
    const inWild = topLevel !== WILDCARD_TOOL && mainConfig?.[WILDCARD_TOOL]?.[subLevel]?.[alias];
    if (inTool !== undefined || inWild !== undefined) {
      hits.push('ai-rules-sync.json');
    }
  }

  if (await fs.pathExists(localPath)) {
    const localConfig = await fs.readJson(localPath);
    const inTool = localConfig?.[topLevel]?.[subLevel]?.[alias];
    const inWild = topLevel !== WILDCARD_TOOL && localConfig?.[WILDCARD_TOOL]?.[subLevel]?.[alias];
    if (inTool !== undefined || inWild !== undefined) {
      hits.push('ai-rules-sync.local.json');
    }
  }

  return hits;
}

async function resolveRemoveTargetPath(
  adapter: SyncAdapter,
  projectPath: string,
  alias: string,
  isUser: boolean
): Promise<{ targetPath: string; exists: boolean; isSymlink: boolean }> {
  let targetDirPath: string;
  if (isUser) {
    targetDirPath = adapter.userTargetDir || adapter.targetDir;
  } else {
    const config = await getCombinedProjectConfig(projectPath);
    targetDirPath = getTargetDir(config, adapter.tool, adapter.subtype, alias, adapter.targetDir);
  }

  const targetDir = path.join(path.resolve(projectPath), targetDirPath);
  const candidates = [path.join(targetDir, alias)];

  const suffixes = adapter.fileSuffixes || adapter.hybridFileSuffixes;
  if (suffixes && suffixes.length > 0) {
    for (const suffix of suffixes) {
      if (!alias.endsWith(suffix)) {
        candidates.push(path.join(targetDir, `${alias}${suffix}`));
      }
    }
  }

  for (const candidate of candidates) {
    const stats = await fs.lstat(candidate).catch(() => null);
    if (stats) {
      return {
        targetPath: candidate,
        exists: true,
        isSymlink: stats.isSymbolicLink()
      };
    }
  }

  return {
    targetPath: candidates[0],
    exists: false,
    isSymlink: false
  };
}

/**
 * Generic remove command handler - works with any adapter
 */
export async function handleRemove(
  adapter: SyncAdapter,
  projectPath: string,
  alias: string,
  isUser: boolean = false,
  options?: RemoveCommandOptions
): Promise<RemoveResult> {
  const hookBase = {
    command: 'remove' as const,
    cwd: projectPath,
    userMode: isUser,
    dryRun: Boolean(options?.dryRun),
    jsonMode: isJsonMode(),
    tool: adapter.tool,
    subtype: adapter.subtype,
    targetDir: isUser && adapter.userTargetDir ? adapter.userTargetDir : adapter.targetDir,
    args: { alias },
    logger: getLogger(),
  };
  await pluginRegistry.runBeforeHook('beforeRemove', { ...hookBase, phase: 'before' });

  if (options?.dryRun) {
    const hits = await getConfigHitsForAlias(adapter, projectPath, alias, isUser);
    const target = await resolveRemoveTargetPath(adapter, projectPath, alias, isUser);
    const classifier = dotfile.create({
      name: adapter.name,
      source: {
        async resolve() {
          throw new Error('resolve() is not used during dry-run classification');
        },
      },
      targetDir: isUser && adapter.userTargetDir ? adapter.userTargetDir : adapter.targetDir,
      targetRoot: projectPath,
      knownSuffixes: adapter.mode === 'hybrid' ? adapter.hybridFileSuffixes : adapter.fileSuffixes,
    });
    const classified = await classifier.classifyTarget(target.targetPath);

    console.log(chalk.bold(`[DRY RUN] Remove ${adapter.tool} ${adapter.subtype} "${alias}"`));
    if (hits.length > 0) {
      console.log(chalk.gray(`  Config entries: ${hits.join(', ')}`));
    } else {
      console.log(chalk.gray('  Config entries: none'));
    }

    if (classified.kind === 'symlink') {
      console.log(chalk.gray(`  Filesystem: remove symlink ${target.targetPath}`));
    } else if (classified.kind === 'hardlink') {
      console.log(chalk.gray(`  Filesystem: remove hardlink ${target.targetPath}`));
    } else if (classified.kind === 'managed-clean') {
      console.log(chalk.gray(`  Filesystem: remove managed ${classified.meta.effectiveMode} ${target.targetPath}`));
    } else if (classified.kind === 'managed-modified') {
      console.log(chalk.yellow(`  Filesystem: skip ${target.targetPath} (managed ${classified.meta.effectiveMode} modified by user — will not delete)`));
      throw new ConflictError(
        `Managed ${classified.meta.effectiveMode} "${target.targetPath}" has local user modifications and would be preserved — not removed.`,
        { path: target.targetPath, entry: alias }
      );
    } else if (classified.kind === 'unmanaged') {
      console.log(chalk.yellow(`  Filesystem: skip ${target.targetPath} (unmanaged real file/directory — will not delete)`));
    } else {
      console.log(chalk.gray(`  Filesystem: no matching path found (checked around ${target.targetPath})`));
    }

    const dryResult: RemoveResult = { removedFrom: hits };
    await pluginRegistry.runAfterHook('afterRemove', { ...hookBase, phase: 'after', results: dryResult });
    return dryResult;
  }

  if (isUser) {
    await adapter.unlink(projectPath, alias, true);
    const { removedFrom } = await removeUserDependency(adapter.configPath, alias);

    if (removedFrom.length > 0) {
      console.log(chalk.green(`Removed "${alias}" from user config: ${removedFrom.join(', ')}`));
    } else {
      console.log(chalk.yellow(`"${alias}" was not found in user config.`));
    }

    const userResult: RemoveResult = { removedFrom };
    await pluginRegistry.runAfterHook('afterRemove', { ...hookBase, phase: 'after', results: userResult });
    return userResult;
  }

  // Project mode: use forProject().remove() to do symlink deletion + manifest update in one step
  const removedFrom = await getConfigHitsForAlias(adapter, projectPath, alias, false);
  const target = await resolveRemoveTargetPath(adapter, projectPath, alias, false);
  const projectRoot = path.resolve(projectPath);
  const targetDirAbsolute = path.dirname(target.targetPath);
  const ignoreEntries = new Set<string>();

  const addIgnoreCandidate = (baseName: string): void => {
    const relativePath = path.relative(projectRoot, path.join(targetDirAbsolute, baseName));
    if (relativePath && relativePath !== '.') {
      ignoreEntries.add(relativePath);
    }
  };

  addIgnoreCandidate(alias);
  if (target.exists) {
    addIgnoreCandidate(path.basename(target.targetPath));
  }

  const suffixes = adapter.fileSuffixes || adapter.hybridFileSuffixes;
  if (suffixes && suffixes.length > 0) {
    for (const suffix of suffixes) {
      if (!alias.endsWith(suffix)) {
        addIgnoreCandidate(`${alias}${suffix}`);
      }
    }
  }

  const removeRes = await adapter.forProject(projectPath, null, false).remove(alias);
  if (removeRes.conflict) {
    throw new ConflictError(
      `Managed copy "${removeRes.targetPath}" has local user modifications and was preserved — not removed.`,
      { path: removeRes.targetPath, entry: alias }
    );
  }

  // Ignore cleanup — try both gitignore and git/info/exclude since we don't know
  // which was used when the entry was originally added
  const gitignorePath = path.join(projectPath, '.gitignore');
  const gitInfoExclude = path.join(projectPath, '.git', 'info', 'exclude');
  for (const entry of ignoreEntries) {
    if (await removeIgnoreEntry(gitignorePath, entry)) {
      console.log(chalk.green(`Removed "${entry}" from .gitignore.`));
    }
    if (await removeIgnoreEntry(gitInfoExclude, entry)) {
      console.log(chalk.green(`Removed "${entry}" from .git/info/exclude.`));
    }
  }

  const projResult: RemoveResult = { removedFrom };
  await pluginRegistry.runAfterHook('afterRemove', { ...hookBase, phase: 'after', results: projResult });
  return projResult;
}
