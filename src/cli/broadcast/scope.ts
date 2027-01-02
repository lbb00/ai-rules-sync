import path from 'path';
import fs from 'fs-extra';
import { ResolvedSource, SyncAdapter } from '../../adapters/types.js';
import { CONCEPT_HINTS, resolveToolByCliName, cliNameForTool } from '../../adapters/cli-groups.js';
import {
  getConfigSectionWithFallback,
  isSourceNameConfigured,
  ProjectConfig,
} from '../../project-config.js';
import { getConfig } from '../../config.js';
import { resolveProfileTools } from '../../commands/profiles.js';
import { runWithStderrLogs } from '../output.js';

/**
 * Commander collector for --tools: accumulates across repeated flags AND
 * splits each value on commas, so `--tools a,b --tools c` and
 * `--tools a --tools b --tools c` both land as ['a', 'b', 'c'].
 */
export function collectTools(value: string, previous: string[]): string[] {
  const parts = value.split(',').map(v => v.trim()).filter(Boolean);
  return previous ? previous.concat(parts) : parts;
}

/** Standard Levenshtein edit distance, used for --tools "did you mean" suggestions. */
function levenshteinDistance(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const dp: number[][] = Array.from({ length: rows }, () => new Array(cols).fill(0));
  for (let i = 0; i < rows; i++) dp[i][0] = i;
  for (let j = 0; j < cols; j++) dp[0][j] = j;
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[rows - 1][cols - 1];
}

/** Candidates within edit distance 2 of `input`, closest first. */
function didYouMean(input: string, candidates: string[], maxDistance = 2): string[] {
  return candidates
    .map(candidate => ({ candidate, distance: levenshteinDistance(input, candidate) }))
    .filter(({ distance }) => distance <= maxDistance)
    .sort((a, b) => a.distance - b.distance || a.candidate.localeCompare(b.candidate))
    .map(({ candidate }) => candidate);
}

/**
 * Existence check on the *repo* side, for `ais <group> add --dry-run`/preview.
 * Delegates to the adapter's own resolveSource when it has one
 * (createSingleSuffixResolver/createMultiSuffixResolver in src/adapters/base.ts)
 * — the exact function real add() calls via GitRepoSource
 * (src/plugin/git-repo-source.ts) — so "would add succeed" and "does
 * dry-run say hit" can't drift apart the way two hand-written copies of the
 * same mode/suffix logic did. Adapters without resolveSource (mostly
 * directory-mode, plus ~30 file-mode adapters that were never given one)
 * resolve through GitRepoSource's own generic path instead: a bare,
 * override-aware exact-name match, mirrored here without the git clone/pull
 * GitSource.resolve() would otherwise do (this only needs the already-cloned
 * local repo on disk, which is all a preview should touch).
 */
export interface RepoEntryCheck {
  hit: boolean;
  /** Resolved source metadata when adapter.resolveSource succeeded */
  resolved?: ResolvedSource;
  /**
   * Set when resolveSource threw something other than its "not found"
   * message — e.g. copilot's suffix-ambiguity error, or agents-md's
   * "only AGENTS.md files are supported" validation error. Every
   * resolveSource implementation's genuine-absence errors consistently say
   * "not found" (base.ts's suffix resolvers, claude-md, codebuddy-md,
   * agents-md); anything else means the entry situation isn't a clean
   * absence, so callers should surface this message instead of a generic
   * "not found in repository".
   */
  error?: string;
}

export async function repoHasEntry(
  adapter: SyncAdapter,
  repoDir: string,
  sourceDir: string,
  name: string,
  overrides: { sourceFileOverride?: string; sourceDirOverride?: string } = {}
): Promise<RepoEntryCheck> {
  if (adapter.resolveSource) {
    try {
      const resolved = await adapter.resolveSource(repoDir, sourceDir, name, overrides);
      return { hit: true, resolved };
    } catch (error: any) {
      const message = error?.message ?? String(error);
      if (/not found/i.test(message)) {
        return { hit: false };
      }
      return { hit: false, error: message };
    }
  }
  const effectiveName = overrides.sourceDirOverride ?? name;
  const exists = await fs.pathExists(path.join(repoDir, sourceDir, effectiveName));
  return { hit: exists };
}

export async function runQuietly<T>(fn: () => Promise<T>, routeToStderr = false): Promise<T> {
  return runWithStderrLogs(fn, { silent: !routeToStderr });
}

/** Context for building the exact replacement command in a CONCEPT_HINTS error. */
export interface ConceptHintExample {
  verb: 'add' | 'remove';
  args: Array<string | undefined>;
}

export function buildConceptHintLine(groupName: string, resolvedTool: string, example?: ConceptHintExample): string | undefined {
  const hintSubtype = CONCEPT_HINTS[groupName]?.[resolvedTool];
  if (!hintSubtype) {
    return undefined;
  }
  const cliName = cliNameForTool(resolvedTool);
  if (!example) {
    return `"${cliName}"'s equivalent concept here is "${hintSubtype}": ais ${cliName} ${hintSubtype} ...`;
  }
  const args = example.args.filter((a): a is string => !!a).join(' ');
  return `"${cliName}"'s equivalent concept here is "${hintSubtype}": ais ${cliName} ${hintSubtype} ${example.verb} ${args}`.trimEnd();
}

/**
 * Resolves --tools/--all into the adapters a broadcast command should act on.
 * Pure (no I/O, no process.exit) so it's directly testable; callers catch
 * the thrown Error and turn it into a printed message + exit(1). Exported
 * for tests to exercise the mutual-exclusion and did-you-mean paths without
 * going through Commander.
 */
export function resolveScopeAdapters(
  groupName: string,
  groupMembers: SyncAdapter[],
  tools: string[] | undefined,
  all: boolean | undefined,
  example?: ConceptHintExample
): SyncAdapter[] {
  const hasTools = !!tools && tools.length > 0;
  if (!hasTools && !all) {
    throw new Error(`"ais ${groupName}" needs a target: pass --tools <list> or --all.`);
  }
  if (hasTools && all) {
    throw new Error(`"ais ${groupName}": --tools and --all are mutually exclusive; pass exactly one.`);
  }

  if (all) {
    return [...groupMembers].sort((a, b) => cliNameForTool(a.tool).localeCompare(cliNameForTool(b.tool)));
  }

  const supportedCliNames = groupMembers.map(a => cliNameForTool(a.tool)).sort();
  const resolved: SyncAdapter[] = [];

  for (const raw of tools!) {
    const resolvedTool = resolveToolByCliName(raw);

    if (!resolvedTool) {
      const suggestions = didYouMean(raw, supportedCliNames);
      const lines = [
        `Unknown tool "${raw}" for --tools.`,
        `Tools supporting "${groupName}": ${supportedCliNames.join(', ')}`
      ];
      if (suggestions.length > 0) {
        lines.push(`Did you mean: ${suggestions.join(', ')}?`);
      }
      throw new Error(lines.join('\n'));
    }

    const adapter = groupMembers.find(a => a.tool === resolvedTool);
    if (!adapter) {
      const cliName = cliNameForTool(resolvedTool);
      const lines = [
        `"${cliName}" has no adapter for the "${groupName}" broadcast group.`,
        `Tools supporting "${groupName}": ${supportedCliNames.join(', ')}`
      ];
      const hintLine = buildConceptHintLine(groupName, resolvedTool, example);
      if (hintLine) {
        lines.push(hintLine);
      }
      throw new Error(lines.join('\n'));
    }

    if (!resolved.includes(adapter)) {
      resolved.push(adapter);
    }
  }

  return resolved;
}

export async function resolveConfiguredScopeAdapters(
  groupName: string,
  groupMembers: SyncAdapter[],
  options: { tools?: string[]; all?: boolean; profile?: string },
  example?: ConceptHintExample,
): Promise<SyncAdapter[]> {
  if (options.profile && (options.all || (options.tools && options.tools.length > 0))) {
    throw new Error(`"ais ${groupName}": --profile is mutually exclusive with --tools and --all.`);
  }
  const tools = options.profile
    ? resolveProfileTools((await getConfig()).profiles, options.profile)
    : options.tools;
  return resolveScopeAdapters(groupName, groupMembers, tools, options.all, example);
}

export function adapterTargetDir(adapter: SyncAdapter, isGlobal: boolean): string {
  return isGlobal ? (adapter.userTargetDir || adapter.targetDir) : adapter.targetDir;
}

/**
 * Whether `key` (or a suffixed variant of it) is already configured for this
 * adapter. File/hybrid-mode entries are stored in config under their
 * suffix-appended name (manager.add() writes the manifest under the
 * suffix-resolved targetName, src/dotany/manager.ts), so a bare exact-key
 * lookup misses an entry added as "foo.md" when re-checking with "foo" —
 * mirrors handleAdd's own suffix-variant pre-check (src/commands/handlers.ts).
 * Also checks isSourceNameConfigured so an entry added under an alias
 * (`"my-alias": { url, rule: key }`) is recognized too — a bare key lookup
 * only finds config entries keyed by their own source name.
 *
 * Reads by adapter.configPath, not [adapter.tool, adapter.subtype] — for
 * every adapter but one they're identical, but agents-md's project-config
 * key is ['agentsMd', 'file'] while its tool/subtype are 'agents-md'/'file'
 * (the config namespace and the repo sourceDir namespace use different
 * keys for that one adapter; resolveSourceDir's repoConfig reads elsewhere
 * in this file are correctly keyed by tool/subtype, a separate config).
 */
export function isEntryConfigured(projectConfig: ProjectConfig, adapter: SyncAdapter, key: string): boolean {
  const [topLevel, subLevel] = adapter.configPath;
  const section = getConfigSectionWithFallback(projectConfig, topLevel, subLevel);
  if (isSourceNameConfigured(section, key)) {
    return true;
  }
  const suffixes = adapter.fileSuffixes ?? adapter.hybridFileSuffixes ?? [];
  return suffixes.some(suffix => {
    const keyWithSuffix = key.endsWith(suffix) ? key : `${key}${suffix}`;
    return isSourceNameConfigured(section, keyWithSuffix);
  });
}

