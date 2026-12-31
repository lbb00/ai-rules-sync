import fs from 'fs-extra';
import path from 'path';
import chalk from 'chalk';
import { runGitStreaming } from './git.js';
import { dotfile } from './dotany/index.js';
import type { LinkMode } from './dotany/types.js';
import { RepoConfig } from './config.js';
import { SyncAdapter, LinkResult, SyncOptions } from './adapters/types.js';
import { addIgnoreEntry, removeIgnoreEntry } from './utils.js';
import { getRepoSourceConfig, getSourceDir, getSourceFileOverride, getSourceDirOverride, getTargetFileOverride, getTargetNameOverride, getCombinedProjectConfig, getTargetDir } from './project-config.js';

/**
 * Generic sync engine that works with any SyncAdapter
 */

/**
 * Link an entry using the specified adapter
 */

async function safeRealpath(p: string): Promise<string> {
    try {
        if (typeof fs.realpath !== 'function') return p;
        const result = await fs.realpath(p);
        return typeof result === 'string' && result.length > 0 ? result : p;
    } catch {
        return p;
    }
}

async function assertSafeTargetPath(absoluteRoot: string, targetPath: string): Promise<void> {
    if (targetPath.includes('\0')) {
        throw new Error(`Invalid target path containing null byte: "${targetPath}"`);
    }
    const resolvedRoot = path.resolve(absoluteRoot);
    const resolvedTarget = path.resolve(targetPath);
    const rel = path.relative(resolvedRoot, resolvedTarget);
    if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
        throw new Error(`Target path "${targetPath}" escapes project root "${resolvedRoot}"`);
    }
    // Also verify symlinked parent directories cannot escape project root
    const realRoot = await safeRealpath(resolvedRoot);
    let ancestor = path.dirname(resolvedTarget);
    while (ancestor !== resolvedRoot && !(await fs.pathExists(ancestor))) {
        const parent = path.dirname(ancestor);
        if (parent === ancestor) break;
        ancestor = parent;
    }
    const realAncestor = await safeRealpath(ancestor);
    const realRel = path.relative(realRoot, realAncestor);
    if (realRel === '..' || realRel.startsWith(`..${path.sep}`) || path.isAbsolute(realRel)) {
        throw new Error(`Target path "${targetPath}" escapes project root via symlinked parent directory "${realAncestor}"`);
    }
}

export async function linkEntry(
    adapter: SyncAdapter,
    options: SyncOptions
): Promise<LinkResult> {
    const { projectPath, name, repo, alias, isLocal = false } = options;
    const repoDir = repo.path;

    // Get source directory from repo config
    const repoConfig = await getRepoSourceConfig(repoDir);
    const sourceDir = getSourceDir(repoConfig, adapter.tool, adapter.subtype, adapter.defaultSourceDir);
    const sourceFileOverride = getSourceFileOverride(repoConfig, adapter.tool, adapter.subtype);
    const sourceDirOverride = getSourceDirOverride(repoConfig, adapter.tool, adapter.subtype);
    const targetFileOverride = getTargetFileOverride(repoConfig, adapter.tool, adapter.subtype);
    const targetNameOverride = getTargetNameOverride(repoConfig, adapter.tool, adapter.subtype);

    // Resolve source
    let sourceName: string;
    let sourcePath: string;
    let suffix: string | undefined;

    if (adapter.resolveSource) {
        const resolved = await adapter.resolveSource(repoDir, sourceDir, name, {
            sourceFileOverride,
            sourceDirOverride,
        });
        sourceName = resolved.sourceName;
        sourcePath = resolved.sourcePath;
        suffix = resolved.suffix;
    } else {
        // Default resolution (directory-only adapters)
        const effectiveName = sourceDirOverride ?? name;
        sourcePath = path.join(repoDir, sourceDir, effectiveName);
        if (!await fs.pathExists(sourcePath)) {
            throw new Error(`Entry "${effectiveName}" not found in repository.`);
        }
        sourceName = effectiveName;
    }

    // Resolve target name (repo config overrides take precedence)
    let targetName: string;
    if (targetFileOverride || targetNameOverride) {
        targetName = targetFileOverride ?? targetNameOverride!;
    } else if (adapter.resolveTargetName) {
        targetName = adapter.resolveTargetName(name, alias, suffix);
    } else {
        targetName = alias || name;
    }

    const absoluteProjectPath = path.resolve(projectPath);

    // Determine target directory
    // Priority: options.targetDir > config entry targetDir > adapter default
    let targetDirPath: string;
    if (options.targetDir) {
        // Use targetDir from options (highest priority - for add command)
        targetDirPath = path.normalize(options.targetDir);
    } else {
        // Check config for existing entry targetDir, or use adapter default
        try {
            const projectConfig = await getCombinedProjectConfig(projectPath);
            targetDirPath = getTargetDir(
                projectConfig,
                adapter.tool,
                adapter.subtype,
                targetName,
                adapter.targetDir
            );
        } catch (e) {
            // If config doesn't exist or can't be read, use adapter default
            targetDirPath = adapter.targetDir;
        }
    }

    // Ensure we always have a valid targetDirPath
    if (!targetDirPath) {
        targetDirPath = adapter.targetDir;
    }

    // In user/global mode, use userTargetDir if the adapter defines one
    if (options.skipIgnore && adapter.userTargetDir) {
        targetDirPath = adapter.userTargetDir;
    }

    const targetDir = path.resolve(absoluteProjectPath, targetDirPath);
    const targetPath = path.resolve(targetDir, targetName);
    await assertSafeTargetPath(absoluteProjectPath, targetPath);

    // Ensure target directory exists
    await fs.ensureDir(targetDir);

    // Create symlink — use lstat (not pathExists) so dangling/broken symlinks are detected and replaced
    const existingStats = await fs.lstat(targetPath).catch(() => null);
    if (existingStats) {
        if (existingStats.isSymbolicLink()) {
            console.log(chalk.yellow(`Entry "${targetName}" already linked. Re-linking...`));
            await fs.remove(targetPath);
        } else {
            console.log(chalk.yellow(`Warning: "${targetPath}" exists and is not a symlink. Skipping to avoid data loss.`));
            return { sourceName, targetName, linked: false };
        }
    }

    await fs.ensureSymlink(sourcePath, targetPath);
    console.log(chalk.green(`Linked "${sourceName}" to project as "${targetName}".`));

    // Handle ignore file (skip for global mode)
    if (!options.skipIgnore) {
        const ignoreEntry = `${targetDirPath}/${targetName}`;
        await handleIgnoreEntry(absoluteProjectPath, ignoreEntry, isLocal, true);
    }

    return { sourceName, targetName, linked: true };
}

/**
 * Unlink an entry using the specified adapter
 */
export async function unlinkEntry(
    adapter: SyncAdapter,
    projectPath: string,
    alias: string,
    isUser: boolean = false
): Promise<void> {
    const absoluteProjectPath = path.resolve(projectPath);

    // In user/global mode, resolve against userTargetDir (mirrors link()'s skipIgnore
    // branch) instead of reading project config, since user mode has no per-entry
    // targetDir overrides stored in ai-rules-sync.json.
    let targetDirPath: string;
    if (isUser) {
        targetDirPath = adapter.userTargetDir || adapter.targetDir;
    } else {
        // Get target directory from project config (for unlink, always read from config)
        const projectConfig = await getCombinedProjectConfig(projectPath);
        targetDirPath = getTargetDir(
            projectConfig,
            adapter.tool,
            adapter.subtype,
            alias,
            adapter.targetDir
        );
    }

    const targetDir = path.resolve(absoluteProjectPath, targetDirPath);

    // Try to find the actual file - it may have a suffix added
    let actualFileName = alias;
    let targetPath = path.resolve(targetDir, alias);
    await assertSafeTargetPath(absoluteProjectPath, targetPath);
    let targetStats = await fs.lstat(targetPath).catch(() => null);

    if (!targetStats) {
        // Try with common suffixes for file-based adapters
        const suffixes = adapter.fileSuffixes || adapter.hybridFileSuffixes;
        if (suffixes) {
            for (const suffix of suffixes) {
                if (!alias.endsWith(suffix)) {
                    const candidatePath = path.join(targetDir, `${alias}${suffix}`);
                    const candidateStats = await fs.lstat(candidatePath).catch(() => null);
                    if (candidateStats) {
                        actualFileName = `${alias}${suffix}`;
                        targetPath = candidatePath;
                        targetStats = candidateStats;
                        break;
                    }
                }
            }
        }
    }

    // Delegate to DotfileManager so symlinks, junctions, hardlinks, and clean managed copies
    // are all removed safely while user-modified copies and unmanaged files are preserved.
    const manager = dotfile.create({
        name: adapter.name,
        source: {
            async resolve() {
                throw new Error('resolve() is not used during unlink');
            },
        },
        targetDir: targetDirPath,
        targetRoot: absoluteProjectPath,
        knownSuffixes: adapter.mode === 'hybrid' ? adapter.hybridFileSuffixes : adapter.fileSuffixes,
    });
    const classified = await manager.classifyTarget(targetPath);
    if (classified.kind === 'unmanaged') {
        console.log(chalk.red(`"${alias}" at ${targetPath} is an unmanaged real file/directory — refusing to delete it. Remove it manually if intended.`));
    } else {
        await manager.remove(alias);
    }

    // Remove from ignore files (try both with and without suffix)
    const ignoreEntries = [
        `${targetDirPath}/${alias}`,
        `${targetDirPath}/${actualFileName}`
    ];

    const gitignorePath = path.join(absoluteProjectPath, '.gitignore');
    for (const ignoreEntry of ignoreEntries) {
        if (await removeIgnoreEntry(gitignorePath, ignoreEntry)) {
            console.log(chalk.green(`Removed "${ignoreEntry}" from .gitignore.`));
        }
    }

    const gitInfoExclude = path.join(absoluteProjectPath, '.git', 'info', 'exclude');
    for (const ignoreEntry of ignoreEntries) {
        if (await removeIgnoreEntry(gitInfoExclude, ignoreEntry)) {
            console.log(chalk.green(`Removed "${ignoreEntry}" from .git/info/exclude.`));
        }
    }
}

/**
 * Handle adding/removing entries from ignore files
 */
async function handleIgnoreEntry(
    projectPath: string,
    entry: string,
    isLocal: boolean,
    add: boolean
): Promise<void> {
    let ignoreFilePath: string;
    let isPrivate = false;

    if (isLocal) {
        const gitInfoExclude = path.join(projectPath, '.git', 'info', 'exclude');
        if (await fs.pathExists(path.dirname(gitInfoExclude))) {
            ignoreFilePath = gitInfoExclude;
            isPrivate = true;
            if (!await fs.pathExists(ignoreFilePath)) {
                await fs.createFile(ignoreFilePath);
            }
        } else {
            console.log(chalk.yellow(`Warning: Could not find .git/info/exclude. Skipping automatic ignore for private entry.`));
            console.log(chalk.yellow(`Please manually add "${entry}" to your private ignore file.`));
            return;
        }
    } else {
        ignoreFilePath = path.join(projectPath, '.gitignore');
        isPrivate = false;
    }

    if (add) {
        const added = await addIgnoreEntry(ignoreFilePath, entry, '# AI Rules Sync');
        const fileName = isPrivate ? '.git/info/exclude' : '.gitignore';

        if (added) {
            console.log(chalk.green(`Added "${entry}" to ${fileName}.`));
        } else {
            console.log(chalk.gray(`"${entry}" already in ${fileName}.`));
        }
    }
}

/**
 * Import options extending SyncOptions
 */
export interface ImportOptions extends SyncOptions {
    commitMessage?: string;
    force?: boolean;
    push?: boolean;
}

/**
 * Import an entry from project to rules repository
 * This is the reverse operation of link - it copies local files to the repo,
 * commits them, removes the originals, and creates symlinks back.
 */
export async function importEntry(
    adapter: SyncAdapter,
    options: ImportOptions
): Promise<{ imported: boolean; sourceName: string; targetName: string }> {
    const { projectPath, name, repo, force = false, push = false, commitMessage } = options;

    const absoluteProjectPath = path.resolve(projectPath);

    // Determine target path in project
    const projectConfig = await getCombinedProjectConfig(projectPath);
    const targetDirPath = getTargetDir(
        projectConfig,
        adapter.tool,
        adapter.subtype,
        name,
        adapter.targetDir
    );
    const targetPath = path.join(absoluteProjectPath, targetDirPath, name);

    // Determine destination path in repo (needed for git operations)
    const repoDir = repo.path;
    const repoConfig = await getRepoSourceConfig(repoDir);
    const sourceDir = getSourceDir(repoConfig, adapter.tool, adapter.subtype, adapter.defaultSourceDir);
    const destPath = path.join(repoDir, sourceDir, name);
    const relativePath = path.relative(repoDir, destPath);

    // Delegate all fs operations (copy, remove, symlink) to manager.import()
    const manager = adapter.forProject(projectPath, repo, options.isLocal);
    const linkResult = await manager.import(targetPath, name, {
        force,
        repoUrl: repo.url,
        linkMode: options.linkMode,
    });
    const sourceName = linkResult.sourceName;
    const targetName = linkResult.targetName;

    // Git add and commit (ai-rules-sync specific, stays in sync-engine)
    await runGitStreaming(['add', relativePath], repoDir);
    const message = commitMessage || `Import ${adapter.tool} ${adapter.subtype}: ${name}`;
    await runGitStreaming(['commit', '-m', message], repoDir);
    console.log(chalk.green(`Committed to rules repository.`));

    if (push) {
        console.log(chalk.gray('Pushing to remote repository...'));
        await runGitStreaming(['push'], repoDir);
        console.log(chalk.green(`Pushed to remote repository.`));
    }

    return { imported: true, sourceName, targetName };
}
