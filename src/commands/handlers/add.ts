import path from 'path';
import chalk from 'chalk';
import type { SyncAdapter } from '../../adapters/types.js';
import { addUserDependency } from '../../project-config.js';
import { formatGlobalInstallGuidance } from '../install-guidance.js';
import { inspectSourceRecoverability } from '../recoverability.js';
import { getLogger } from '../../logger.js';
import { isJsonMode } from '../../runtime.js';
import { pluginRegistry } from '../../plugins/index.js';
import { manageEntryIgnore, manageLocalConfigIgnore, type CommandContext, type AddOptions, type AddResult } from './context.js';


/**
 * Generic add command handler - works with any adapter
 */
export async function handleAdd(
  adapter: SyncAdapter,
  ctx: CommandContext,
  name: string,
  alias?: string,
  options?: AddOptions
): Promise<AddResult> {
  const resolvedTargetDir = options?.targetDir || (ctx.user && adapter.userTargetDir ? adapter.userTargetDir : adapter.targetDir);
  const hookBase = {
    command: 'add' as const,
    cwd: ctx.projectPath,
    userMode: Boolean(ctx.user),
    dryRun: false,
    jsonMode: isJsonMode(),
    tool: adapter.tool,
    subtype: adapter.subtype,
    targetDir: resolvedTargetDir,
    args: { name, alias, isLocal: ctx.isLocal, linkMode: options?.linkMode },
    logger: getLogger(),
  };
  await pluginRegistry.runBeforeHook('beforeAdd', { ...hookBase, phase: 'before' });

  console.log(chalk.gray(`Using repository: ${chalk.cyan(ctx.repo.name)} (${ctx.repo.url})`));

  // Pre-check for conflict if using targetDir without alias
  // This is a best-effort check using the input name, but may not catch all cases
  // due to suffix resolution happening during link
  if (options?.targetDir && !alias) {
    const { getCombinedProjectConfig, getEntryConfig } = await import('../../project-config.js');
    const projectConfig = await getCombinedProjectConfig(ctx.projectPath);

    // Check with the input name first
    let existingEntry = getEntryConfig(projectConfig, adapter.tool, adapter.subtype, name);
    let foundKey = name;

    // Also check common suffix variations for file-based adapters
    const suffixes = adapter.fileSuffixes || adapter.hybridFileSuffixes;
    if (!existingEntry && suffixes) {
      for (const suffix of suffixes) {
        const nameWithSuffix = name.endsWith(suffix) ? name : `${name}${suffix}`;
        existingEntry = getEntryConfig(projectConfig, adapter.tool, adapter.subtype, nameWithSuffix);
        if (existingEntry) {
          foundKey = nameWithSuffix;
          break;
        }
      }
    }

    if (existingEntry) {
      const existingTargetDir = typeof existingEntry === 'object' ? existingEntry.targetDir : undefined;
      if (existingTargetDir !== options.targetDir) {
        throw new Error(
          `Entry "${foundKey}" already exists in configuration (target: ${existingTargetDir || adapter.targetDir}).\n` +
          `To add the same rule to a different location, use an alias:\n` +
          `  ais ${adapter.tool} add ${name} <alias> -d ${options.targetDir}`
        );
      }
    }
  }

  if (ctx.user) {
    // User mode: link only (no manifest for user mode via forProject)
    const result = await adapter.link({
      projectPath: ctx.projectPath,
      name,
      repo: ctx.repo,
      alias,
      isLocal: ctx.isLocal,
      targetDir: options?.targetDir,
      skipIgnore: ctx.skipIgnore,
      linkMode: options?.linkMode,
    });
    // Mirror project mode's DotfileManager.add(), which returns before writing
    // to the manifest on conflict: don't record a dependency the filesystem
    // doesn't actually reflect (a real, non-symlink file/dir sat at the target
    // and adapter.link() refused to touch it — see DotfileManager.add() in dotany/manager.ts).
    if (!result.linked) {
      const addResult: AddResult = {
        sourceName: result.sourceName,
        targetName: result.targetName,
        linked: false
      };
      await pluginRegistry.runAfterHook('afterAdd', { ...hookBase, phase: 'after', results: addResult });
      return addResult;
    }
    const depAlias = alias || (result.targetName === result.sourceName ? undefined : result.targetName);
    await addUserDependency(
      adapter.configPath,
      result.sourceName,
      ctx.repo.url,
      depAlias,
      options?.targetDir,
      options?.linkMode
    );
    console.log(chalk.green(`Updated user config dependency.`));
    if (result.linked && !ctx.suppressUserGuidance) {
      const targetPath = path.join(ctx.projectPath, options?.targetDir || adapter.userTargetDir || adapter.targetDir, result.targetName);
      console.log(`\n${formatGlobalInstallGuidance([{ tool: adapter.tool, targetPath, action: 'added' }])}`);
      const recoverability = await inspectSourceRecoverability(ctx.repo);
      if (!recoverability.recoverable) console.log(chalk.yellow(`\nWarning: ${recoverability.message}`));
    }
    const addResult: AddResult = {
      sourceName: result.sourceName,
      targetName: result.targetName,
      linked: result.linked
    };
    await pluginRegistry.runAfterHook('afterAdd', { ...hookBase, phase: 'after', results: addResult });
    return addResult;
  }

  // Project mode: use forProject().add() to do symlink + manifest in one step
  const manager = adapter.forProject(ctx.projectPath, ctx.repo, ctx.isLocal);
  const result = await manager.add(name, {
    alias,
    targetDir: options?.targetDir,
    repoUrl: ctx.repo.url,
    linkMode: options?.linkMode,
  });

  // Ignore file management (ai-rules-sync specific, not dotfile layer responsibility)
  if (result.linked) {
    const relEntry = path.relative(path.resolve(ctx.projectPath), result.targetPath);
    await manageEntryIgnore(ctx.projectPath, ctx.isLocal, relEntry);
  }

  const configFileName = ctx.isLocal ? 'ai-rules-sync.local.json' : 'ai-rules-sync.json';
  console.log(chalk.green(`Updated ${configFileName} dependency.`));

  if (ctx.isLocal) {
    await manageLocalConfigIgnore(ctx.projectPath);
  }

  const addResult: AddResult = {
    sourceName: result.sourceName,
    targetName: result.targetName,
    linked: result.linked
  };
  await pluginRegistry.runAfterHook('afterAdd', { ...hookBase, phase: 'after', results: addResult });
  return addResult;
}
