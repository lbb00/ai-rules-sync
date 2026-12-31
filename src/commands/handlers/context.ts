import path from 'path';
import fs from 'fs-extra';
import chalk from 'chalk';
import type { RepoConfig } from '../../config.js';
import type { SyncAdapter } from '../../adapters/types.js';
import type { LinkMode } from '../../dotany/types.js';
import { addIgnoreEntry } from '../../utils.js';

export interface CommandContext {
  projectPath: string;
  repo: RepoConfig;
  isLocal: boolean;
  /** When true, uses user config (user.json) instead of project config */
  user?: boolean;
  /** When true, skip gitignore management (used for user mode) */
  skipIgnore?: boolean;
  /** Broadcast commands aggregate user guidance after all tools finish. */
  suppressUserGuidance?: boolean;
}

/**
 * Options for add command
 */
export interface AddOptions {
  local?: boolean;
  targetDir?: string;
  /** When true, uses user config (user.json) instead of project config */
  user?: boolean;
  /** Optional link strategy override (auto | symlink | junction | hardlink | copy) */
  linkMode?: LinkMode;
}

/**
 * Result of an add operation
 */
export interface AddResult {
  sourceName: string;
  targetName: string;
  linked: boolean;
}

/**
 * Add a newly-linked entry's target path to .gitignore (or .git/info/exclude for
 * --local entries) so it doesn't show up as untracked noise in `git status`.
 * Shared by handleAdd and add-all's bulk install path so both stay in sync.
 */
export async function manageEntryIgnore(
  projectPath: string,
  isLocal: boolean,
  relEntry: string
): Promise<void> {
  if (isLocal) {
    const gitInfoExclude = path.join(projectPath, '.git', 'info', 'exclude');
    if (await fs.pathExists(path.dirname(gitInfoExclude))) {
      await fs.ensureFile(gitInfoExclude);
      if (await addIgnoreEntry(gitInfoExclude, relEntry, '# AI Rules Sync')) {
        console.log(chalk.green(`Added "${relEntry}" to .git/info/exclude.`));
      } else {
        console.log(chalk.gray(`"${relEntry}" already in .git/info/exclude.`));
      }
    } else {
      console.log(chalk.yellow(`Warning: Could not find .git/info/exclude. Skipping automatic ignore for private entry.`));
      console.log(chalk.yellow(`Please manually add "${relEntry}" to your private ignore file.`));
    }
  } else {
    const gitignorePath = path.join(projectPath, '.gitignore');
    if (await addIgnoreEntry(gitignorePath, relEntry, '# AI Rules Sync')) {
      console.log(chalk.green(`Added "${relEntry}" to .gitignore.`));
    } else {
      console.log(chalk.gray(`"${relEntry}" already in .gitignore.`));
    }
  }
}

/**
 * Ensure the private local config file itself is gitignored (parity for any
 * install path that writes to ai-rules-sync.local.json).
 */
export async function manageLocalConfigIgnore(projectPath: string): Promise<void> {
  const gitignorePath = path.join(projectPath, '.gitignore');
  const added = await addIgnoreEntry(gitignorePath, 'ai-rules-sync.local.json', '# Local AI Rules Sync Config');
  if (added) {
    console.log(chalk.green(`Added "ai-rules-sync.local.json" to .gitignore.`));
  }
}
