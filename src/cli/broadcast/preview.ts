import os from 'os';
import path from 'path';
import fs from 'fs-extra';
import chalk from 'chalk';
import { computeContentHash, isEffectiveModeCompatible } from '../../dotany/index.js';
import type { LinkMode } from '../../dotany/types.js';
import { SyncAdapter } from '../../adapters/types.js';
import { cliNameForTool } from '../../adapters/cli-groups.js';
import {
  getCombinedProjectConfig,
  getRepoSourceConfig,
  getSourceDirOverride,
  getSourceFileOverride,
  getTargetFileOverride,
  getTargetNameOverride,
  resolveSourceDir,
  SourceDirOrigin,
} from '../../project-config.js';
import { getUserProjectConfig, RepoConfig } from '../../config.js';
import {
  adapterTargetDir,
  isEntryConfigured,
  repoHasEntry,
} from './scope.js';

export interface AddPreviewRow {
  tool: string;
  cliName: string;
  origin: SourceDirOrigin;
  sourceDir: string;
  hit: boolean;
  configured: boolean;
  action: 'will-add' | 'skip: not-in-repo' | 'skip: already-configured' | 'skip: conflict';
  /** Actual resolved target filename (applying suffix and targetName overrides just like DotfileManager.add) */
  targetName: string;
  targetPath: string;
  /** The real resolveSource error, when `action` is 'skip: not-in-repo' for a reason other than plain absence (see RepoEntryCheck). */
  error?: string;
}

/**
 * Preview a single tool's outcome for `ais <group> add`: where its repo
 * source resolves from (and via which priority tier — resolveSourceDir's
 * origin), whether the named entry actually exists there, and whether the
 * target project/user config already has it. Exported so dry-run's origin
 * column can be tested directly against fabricated repo layouts.
 */
export async function buildAddPreviewRow(
  adapter: SyncAdapter,
  repo: RepoConfig,
  name: string,
  alias: string | undefined,
  isGlobal: boolean,
  linkMode?: LinkMode
): Promise<AddPreviewRow> {
  const repoConfig = await getRepoSourceConfig(repo.path);
  const { dir, origin } = resolveSourceDir(repoConfig, adapter.tool, adapter.subtype, adapter.defaultSourceDir);
  const repoSourceDir = path.join(repo.path, dir);
  const overrides = {
    sourceFileOverride: getSourceFileOverride(repoConfig, adapter.tool, adapter.subtype),
    sourceDirOverride: getSourceDirOverride(repoConfig, adapter.tool, adapter.subtype)
  };
  const { hit, resolved, error: resolveError } = await repoHasEntry(adapter, repo.path, dir, name, overrides);

  const configKey = alias || name;
  const targetFileOverride = getTargetFileOverride(repoConfig, adapter.tool, adapter.subtype);
  const targetNameOverride = getTargetNameOverride(repoConfig, adapter.tool, adapter.subtype);
  const targetName = targetFileOverride
    ?? targetNameOverride
    ?? (resolved && adapter.resolveTargetName
      ? adapter.resolveTargetName(name, alias, resolved.suffix)
      : configKey);
  const projectRoot = isGlobal ? os.homedir() : process.cwd();
  const projectConfig = isGlobal ? await getUserProjectConfig() : await getCombinedProjectConfig(projectRoot);
  const configured = isEntryConfigured(projectConfig, adapter, configKey);
  const targetRel = path.join(adapterTargetDir(adapter, isGlobal), targetName);

  let action: AddPreviewRow['action'];
  let rowError = resolveError;
  if (!hit) {
    action = 'skip: not-in-repo';
  } else {
    const targetAbs = path.resolve(projectRoot, targetRel);
    const previewManager = adapter.forProject(projectRoot, null, false, isGlobal, linkMode, true);
    const classified = await previewManager.classifyTarget(targetAbs);
    const requestedMode = linkMode ?? previewManager.linkMode;
    const requestedSourcePath = resolved
      ? path.resolve(resolved.sourcePath)
      : path.resolve(repo.path, dir, overrides.sourceDirOverride ?? name);

    let targetSatisfiesRequest = false;
    if (classified.kind === 'symlink') {
      const [currentReal, requestedReal] = await Promise.all([
        fs.realpath(classified.resolvedTarget).catch(() => path.resolve(classified.resolvedTarget)),
        fs.realpath(requestedSourcePath).catch(() => requestedSourcePath),
      ]);
      targetSatisfiesRequest = isEffectiveModeCompatible(requestedMode, 'symlink')
        && currentReal === requestedReal;
    } else if (classified.kind === 'hardlink') {
      targetSatisfiesRequest = classified.inSync
        && isEffectiveModeCompatible(requestedMode, 'hardlink')
        && path.resolve(classified.sourcePath) === requestedSourcePath;
    } else if (classified.kind === 'managed-clean') {
      targetSatisfiesRequest = isEffectiveModeCompatible(requestedMode, classified.meta.effectiveMode)
        && path.resolve(classified.meta.sourcePath) === requestedSourcePath
        && (await computeContentHash(requestedSourcePath).catch(() => null)) === classified.currentHash;
    }

    if (classified.kind === 'unmanaged' || classified.kind === 'managed-modified') {
      action = 'skip: conflict';
      rowError = classified.kind === 'managed-modified'
        ? `Managed ${classified.meta.effectiveMode} at ${targetRel} has local user modifications — will not overwrite`
        : `Real file/directory already exists at ${targetRel} — will not overwrite`;
    } else if (configured && targetSatisfiesRequest) {
      action = 'skip: already-configured';
    } else {
      action = 'will-add';
    }
  }

  return {
    tool: adapter.tool,
    cliName: cliNameForTool(adapter.tool),
    origin,
    sourceDir: repoSourceDir,
    hit,
    configured,
    action,
    targetName,
    targetPath: targetRel,
    ...(rowError ? { error: rowError } : {})
  };
}

/**
 * Resolve the exact on-disk source path for an add preview without mutating git checkouts
 * or changing the AddPreviewRow JSON envelope.
 */
export async function resolveAddPreviewSourcePath(
  adapter: SyncAdapter,
  repo: RepoConfig,
  name: string
): Promise<string | null> {
  const repoConfig = await getRepoSourceConfig(repo.path);
  const { dir } = resolveSourceDir(repoConfig, adapter.tool, adapter.subtype, adapter.defaultSourceDir);
  const overrides = {
    sourceFileOverride: getSourceFileOverride(repoConfig, adapter.tool, adapter.subtype),
    sourceDirOverride: getSourceDirOverride(repoConfig, adapter.tool, adapter.subtype),
  };
  const check = await repoHasEntry(adapter, repo.path, dir, name, overrides);
  if (!check.hit) return null;
  if (check.resolved) return path.resolve(check.resolved.sourcePath);
  const effectiveName = overrides.sourceDirOverride ?? name;
  return path.resolve(repo.path, dir, effectiveName);
}

/**
 * Rows --strict turns from a warning into a dry-run failure: entries the
 * broadcast group would otherwise silently skip because the repo has
 * nothing at the resolved source dir. Split out from runAdd so the --strict
 * wiring is directly testable without going through Commander/process.exit.
 */
export function selectStrictFailures(rows: AddPreviewRow[], strict: boolean | undefined): AddPreviewRow[] {
  return strict ? rows.filter(r => r.action === 'skip: not-in-repo') : [];
}

export function printAddPreviewTable(groupName: string, rows: AddPreviewRow[]): void {
  console.log(chalk.bold(`\n[DRY RUN] ais ${groupName} add — preview:\n`));
  for (const row of rows) {
    const color = row.action === 'will-add' ? chalk.green : chalk.yellow;
    const suffix = row.error ? chalk.red(` (${row.error})`) : '';
    console.log(
      `  ${row.cliName.padEnd(12)} (${row.origin.padEnd(8)}) ${color(row.action.padEnd(24))} -> ${row.targetPath}${suffix}`
    );
  }
}

