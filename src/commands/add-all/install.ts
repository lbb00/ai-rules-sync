import path from 'path';
import readline from 'readline';
import chalk from 'chalk';
import type { AdapterRegistry } from '../../adapters/types.js';
import type { RepoConfig } from '../../config.js';
import { getLogger } from '../../logger.js';
import { pluginRegistry } from '../../plugins/index.js';
import { assertInteractive, isJsonMode } from '../../runtime.js';
import { manageEntryIgnore, manageLocalConfigIgnore } from '../handlers.js';
import { discoverAllEntries } from './discover.js';
import type { AddAllOptions, AddAllResult, DiscoveredEntry } from './types.js';

/**
 * Simple yes/no prompt using readline
 */
async function prompt(question: string, defaultAnswer: boolean = true): Promise<boolean> {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    return new Promise((resolve) => {
        const defaultHint = defaultAnswer ? '[Y/n]' : '[y/N]';
        rl.question(`${question} ${defaultHint}: `, (answer) => {
            rl.close();
            const normalized = answer.trim().toLowerCase();
            if (normalized === '') {
                resolve(defaultAnswer);
            } else {
                resolve(normalized === 'y' || normalized === 'yes');
            }
        });
    });
}


/**
 * Install discovered entries
 */
export async function installDiscoveredEntries(
    projectPath: string,
    entries: DiscoveredEntry[],
    repo: RepoConfig,
    options: AddAllOptions
): Promise<AddAllResult> {
    const result: AddAllResult = {
        installed: 0,
        skipped: 0,
        conflicts: [],
        errors: [],
        actions: []
    };

    if (options.interactive) {
        assertInteractive('add-all --interactive', ['ais add-all --dry-run --json', 'ais add-all --json']);
    }

    for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const progress = `[${i + 1}/${entries.length}]`;

        // Skip if already in config (unless force or interactive)
        if (entry.alreadyInConfig && !options.force) {
            if (options.skipExisting || !options.interactive) {
                if (!options.quiet) {
                    console.log(chalk.yellow(`${progress} ${entry.adapter.name}/${entry.entryName} ⊘ (already configured)`));
                }
                result.skipped++;
                result.actions.push({
                    op: 'link',
                    tool: entry.adapter.tool,
                    subtype: entry.adapter.subtype,
                    entry: entry.entryName,
                    sourcePath: entry.sourcePath,
                    targetPath: path.join(entry.adapter.targetDir, entry.entryName),
                    status: 'noop',
                    reason: 'already-configured',
                });
                continue;
            }
        }

        // Interactive mode: prompt for each entry
        if (options.interactive) {
            const typeLabel = entry.isDirectory ? ' (directory)' : '';
            const alreadyLabel = entry.alreadyInConfig ? ' [already configured]' : '';
            const shouldInstall = await prompt(
                `Install ${entry.adapter.name}/${entry.entryName}${typeLabel}${alreadyLabel}?`,
                !entry.alreadyInConfig
            );

            if (!shouldInstall) {
                if (!options.quiet) {
                    console.log(chalk.gray(`${progress} Skipped`));
                }
                result.skipped++;
                continue;
            }
        }

        // Dry run: inspect target path for conflict and record action plan
        if (options.dryRun) {
            const targetDir = entry.adapter.targetDir;
            const targetName = entry.sourceName || entry.entryName;
            const targetRel = path.join(targetDir, targetName);
            const targetAbs = path.join(projectPath, targetRel);
            const classified = await entry.adapter
                .forProject(projectPath, null, Boolean(options.isLocal), false, options.linkMode, true)
                .classifyTarget(targetAbs);
            const isConflict = classified.kind === 'unmanaged' || classified.kind === 'managed-modified';
            if (isConflict) {
                const msg = classified.kind === 'managed-modified'
                    ? `Managed ${classified.meta.effectiveMode} at ${targetRel} has local user modifications — not overwritten`
                    : `Real file/directory already exists at ${targetRel} — not overwritten`;
                if (!options.quiet) {
                    console.log(chalk.red(`${progress} ${entry.adapter.name}/${entry.entryName} ✗ (conflict: ${targetRel})`));
                }
                result.skipped++;
                result.conflicts.push({ entry: `${entry.adapter.name}/${entry.entryName}`, targetPath: targetRel, error: msg });
                result.actions.push({
                    op: 'conflict',
                    tool: entry.adapter.tool,
                    subtype: entry.adapter.subtype,
                    entry: entry.entryName,
                    sourcePath: entry.sourcePath,
                    targetPath: targetRel,
                    status: 'conflict',
                    reason: msg,
                });
            } else {
                const typeLabel = entry.isDirectory ? ' (dir)' : '';
                if (!options.quiet) {
                    console.log(`${progress} ${entry.adapter.name}/${entry.entryName}${typeLabel} → ${targetDir}/${entry.entryName}`);
                }
                result.installed++;
                result.actions.push({
                    op: 'link',
                    tool: entry.adapter.tool,
                    subtype: entry.adapter.subtype,
                    entry: entry.entryName,
                    sourcePath: entry.sourcePath,
                    targetPath: targetRel,
                    status: 'will-do',
                });
            }
            continue;
        }

        // Actually install the entry
        try {
            // Use adapter's addDependency and link methods
            await entry.adapter.addDependency(
                projectPath,
                entry.entryName,
                repo.url,
                entry.entryName, // Use same name as alias
                options.isLocal || false,
                undefined,
                options.linkMode
            );

            const linkResult = await entry.adapter.link({
                projectPath,
                name: entry.entryName,
                repo,
                alias: entry.entryName,
                isLocal: options.isLocal || false,
                linkMode: options.linkMode,
            });

            const relEntry = path.join(entry.adapter.targetDir, linkResult.targetName);
            if (!linkResult.linked) {
                const msg = `Real file/directory already exists at ${relEntry} — not overwritten`;
                result.skipped++;
                result.conflicts.push({
                    entry: `${entry.adapter.name}/${entry.entryName}`,
                    targetPath: relEntry,
                    error: msg,
                });
                result.actions.push({
                    op: 'conflict',
                    tool: entry.adapter.tool,
                    subtype: entry.adapter.subtype,
                    entry: entry.entryName,
                    sourcePath: entry.sourcePath,
                    targetPath: relEntry,
                    status: 'conflict',
                    reason: msg,
                });
                if (!options.quiet) {
                    console.log(chalk.red(`${progress} ${entry.adapter.name}/${entry.entryName} ✗ (conflict: ${relEntry})`));
                }
                continue;
            }

            // Ignore file management, same as "ais <tool> add" (see handleAdd)
            await manageEntryIgnore(projectPath, options.isLocal || false, relEntry);

            if (!options.quiet) {
                const targetDir = entry.adapter.targetDir;
                const targetName = entry.entryName;
                const typeLabel = entry.isDirectory ? ' (dir)' : '';
                console.log(chalk.green(`${progress} ${entry.adapter.name}/${entry.entryName}${typeLabel} → ${targetDir}/${targetName} ✓`));
            }

            result.installed++;
            result.actions.push({
                op: 'link',
                tool: entry.adapter.tool,
                subtype: entry.adapter.subtype,
                entry: entry.entryName,
                sourcePath: entry.sourcePath,
                targetPath: relEntry,
                status: 'done',
            });
        } catch (error: any) {
            result.errors.push({
                entry: `${entry.adapter.name}/${entry.entryName}`,
                error: error.message
            });
            result.actions.push({
                op: 'error',
                tool: entry.adapter.tool,
                subtype: entry.adapter.subtype,
                entry: entry.entryName,
                sourcePath: entry.sourcePath,
                status: 'error',
                reason: error.message,
            });

            if (!options.quiet) {
                console.log(chalk.red(`${progress} ${entry.adapter.name}/${entry.entryName} ✗ (${error.message})`));
            }
        }
    }

    // Parity with "ais <tool> add --local": gitignore the private config file itself.
    if (options.isLocal && !options.dryRun && result.installed > 0) {
        await manageLocalConfigIgnore(projectPath);
    }

    return result;
}

/**
 * Main handler for add-all command
 */
export async function handleAddAll(
    projectPath: string,
    repo: RepoConfig,
    adapterRegistry: AdapterRegistry,
    options: AddAllOptions
): Promise<AddAllResult> {
    if (options.interactive) {
        assertInteractive('add-all --interactive', ['ais add-all --dry-run --json', 'ais add-all --json']);
    }
    // Discover entries
    if (!options.quiet) {
        console.log(chalk.gray('Discovering entries from repository...'));
    }

    const entries = await discoverAllEntries(projectPath, repo, adapterRegistry, {
        tools: options.tools,
        adapters: options.adapters,
        sourceDirOverrides: options.sourceDirOverrides
    });

    if (entries.length === 0) {
        if (!options.quiet) {
            console.log(chalk.yellow('No entries found in repository.'));
        }
        return { installed: 0, skipped: 0, conflicts: [], errors: [], actions: [] };
    }

    // Group by adapter for summary
    if (!options.quiet && !options.dryRun) {
        const groupedCounts = new Map<string, number>();
        for (const entry of entries) {
            const count = groupedCounts.get(entry.adapter.name) || 0;
            groupedCounts.set(entry.adapter.name, count + 1);
        }

        for (const [adapterName, count] of groupedCounts) {
            console.log(chalk.gray(`  ${adapterName}: ${count} entries`));
        }
        console.log(chalk.gray(`Total: ${entries.length} entries discovered\n`));
    }

    // Dry run header
    if (options.dryRun && !options.quiet) {
        console.log(chalk.bold('[DRY RUN] Would install:\n'));
    } else if (!options.quiet) {
        console.log(chalk.gray('Installing entries:\n'));
    }

    const hookBase = {
        command: 'add' as const,
        cwd: projectPath,
        userMode: false,
        dryRun: Boolean(options.dryRun),
        jsonMode: isJsonMode(),
        args: {
            addAll: true,
            entryCount: entries.length,
            local: Boolean(options.isLocal),
            force: Boolean(options.force),
            linkMode: options.linkMode,
        },
        logger: getLogger(),
    };
    await pluginRegistry.runBeforeHook('beforeAdd', { ...hookBase, phase: 'before' });

    // Install entries
    const result = await installDiscoveredEntries(projectPath, entries, repo, options);

    await pluginRegistry.runAfterHook('afterAdd', { ...hookBase, phase: 'after', results: result });

    // Dry run footer
    if (options.dryRun && !options.quiet) {
        console.log(chalk.gray(`\nTotal: ${result.installed} entries would be installed`));
        console.log(chalk.gray('Run without --dry-run to perform installation'));
    }

    return result;
}

