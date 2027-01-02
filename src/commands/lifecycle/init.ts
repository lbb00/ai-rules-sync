import path from 'path';
import fs from 'fs-extra';
import { adapterRegistry } from '../../adapters/index.js';
import { resolveToolByCliName } from '../../adapters/cli-groups.js';
import type { ActionPlanItem } from '../../action-plan.js';
import { CliError, ExitCode } from '../../errors.js';
import { CURRENT_CONFIG_VERSION, SourceDirConfig, WILDCARD_TOOL } from '../../project-config.js';
import type { InitOptions, InitResult } from './types.js';

/**
 * Resolves a user-typed --only/--exclude value to the adapter registry's
 * internal tool name, accepting a CLI group name (e.g. "agy") the same way
 * add-all's --tools and the broadcast groups' --tools already do
 * (resolveToolByCliName in src/adapters/cli-groups.js) — otherwise
 * `--only agy` silently matches nothing since no adapter's `tool` field is
 * literally "agy".
 */
function toAdapterToolName(value: string): string {
  const lowered = value.toLowerCase();
  return resolveToolByCliName(lowered) ?? lowered;
}

function getFilteredAdapters(only?: string[], exclude?: string[]) {
  let adapters = adapterRegistry.all();
  if (only && only.length > 0) {
    const set = new Set(only.map(toAdapterToolName));
    adapters = adapters.filter(a => set.has(a.tool));
  } else if (exclude && exclude.length > 0) {
    const set = new Set(exclude.map(toAdapterToolName));
    adapters = adapters.filter(a => !set.has(a.tool));
  }
  return adapters;
}

/**
 * Subtypes whose repo content is the *same thing* regardless of which tool
 * reads it (a skill or a rule doesn't change meaning between claude/cursor/
 * codex), so multiple tools can point at one shared repo directory for them.
 * Deliberately a fixed list, not derived from adapter counts or reused from
 * `BROADCAST_GROUPS` (cli-groups.ts): that map answers "which subtypes get a
 * broadcast CLI verb" and folds 'md' + 'file' into one 'md' group for UX
 * convenience, but CLAUDE.md and AGENTS.md are different files with
 * different content — sharing a directory for them would be wrong even
 * though they're broadcast together. This list answers a narrower question
 * ("can two tools safely point at the same repo directory for this
 * subtype"), so 'md' and 'file' must stay off it despite being on
 * BROADCAST_GROUPS.
 */
const SHAREABLE_TEMPLATE_SUBTYPES: readonly string[] = ['skills', 'agents', 'rules', 'commands', 'prompts'];

function buildTemplateSourceDirConfig(adapters: ReturnType<typeof adapterRegistry.all>): SourceDirConfig {
  const sourceDir: SourceDirConfig = {};

  const adaptersBySubtype = new Map<string, typeof adapters>();
  for (const adapter of adapters) {
    const list = adaptersBySubtype.get(adapter.subtype) || [];
    list.push(adapter);
    adaptersBySubtype.set(adapter.subtype, list);
  }

  for (const subtypeAdapters of adaptersBySubtype.values()) {
    const subtype = subtypeAdapters[0].subtype;
    const distinctTools = new Set(subtypeAdapters.map(a => a.tool));
    const shareable = SHAREABLE_TEMPLATE_SUBTYPES.includes(subtype) && distinctTools.size >= 2;

    if (shareable) {
      // Flat shared directory, e.g. sourceDir['*'].skills = 'skills'. Content
      // for different tools under this subtype coexists in one directory,
      // disambiguated at discovery time by each adapter's fileSuffixes/mode.
      const wildcardSection = sourceDir[WILDCARD_TOOL] || {};
      wildcardSection[subtype] = subtype;
      sourceDir[WILDCARD_TOOL] = wildcardSection;
      continue;
    }

    // Not shareable (tool-specific content) or only one tool left after
    // --only/--exclude filtering (sharing would be pointless) — fall back
    // to one explicit entry per adapter, same as pre-wildcard behavior.
    for (const adapter of subtypeAdapters) {
      const toolSection = sourceDir[adapter.tool] || {};
      if (!toolSection[adapter.subtype]) {
        toolSection[adapter.subtype] = adapter.defaultSourceDir;
      }
      sourceDir[adapter.tool] = toolSection;
    }
  }

  return sourceDir;
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) {
    return '[' + value.map(canonicalJson).join(',') + ']';
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => JSON.stringify(k) + ':' + canonicalJson(v));
    return '{' + entries.join(',') + '}';
  }
  return JSON.stringify(value);
}

export async function initRulesRepository(options: InitOptions): Promise<InitResult> {
  const dryRun = options.dryRun === true;
  const projectPath = options.name
    ? path.resolve(options.cwd, options.name)
    : path.resolve(options.cwd);

  const adapters = getFilteredAdapters(options.only, options.exclude);
  const sourceDir = buildTemplateSourceDirConfig(adapters);
  const desiredConfig = { version: CURRENT_CONFIG_VERSION, sourceDir };

  const configPath = path.join(projectPath, 'ai-rules-sync.json');
  const configExists = await fs.pathExists(configPath);
  const actions: ActionPlanItem[] = [];
  let configChanged = true;

  if (configExists) {
    let existing: unknown;
    let parseFailed = false;
    try {
      existing = await fs.readJson(configPath);
    } catch {
      parseFailed = true;
    }

    if (!parseFailed && canonicalJson(existing) === canonicalJson(desiredConfig)) {
      // Idempotent no-op: config already matches desired state
      configChanged = false;
      actions.push({
        op: 'write-config',
        targetPath: configPath,
        status: 'noop',
        reason: 'already-up-to-date',
      });
    } else if (!options.force) {
      throw new CliError(`"${configPath}" already exists with different content. Use --force to overwrite.`, {
        code: 'INIT_CONFLICT',
        exitCode: ExitCode.CONFLICT,
        path: configPath,
        hint: 'Pass --force to overwrite the existing ai-rules-sync.json.',
        next: [`ais init${options.name ? ' ' + options.name : ''} --force`],
      });
    } else {
      actions.push({
        op: 'write-config',
        targetPath: configPath,
        status: dryRun ? 'will-do' : 'done',
        reason: 'overwrite (--force)',
      });
    }
  } else {
    actions.push({
      op: 'write-config',
      targetPath: configPath,
      status: dryRun ? 'will-do' : 'done',
    });
  }

  if (!dryRun) {
    await fs.ensureDir(projectPath);
    if (configChanged) {
      await fs.writeJson(configPath, desiredConfig, { spaces: 2 });
    }
  }

  const createdDirectories: string[] = [];
  let dirsChanged = false;
  if (options.createDirs !== false) {
    // Build directories from the generated sourceDir config, not from the
    // adapter list directly — a wildcard entry (sourceDir['*'].skills) means
    // one shared directory, not one per adapter that happens to share it.
    const dirs = new Set<string>();
    for (const toolSection of Object.values(sourceDir)) {
      if (!toolSection) continue;
      for (const value of Object.values(toolSection)) {
        const relativeDir = typeof value === 'string' ? value : value.dir;
        if (!relativeDir || relativeDir === '.') {
          continue;
        }
        dirs.add(relativeDir);
      }
    }

    for (const relativeDir of Array.from(dirs).sort()) {
      const fullDir = path.join(projectPath, relativeDir);
      const exists = await fs.pathExists(fullDir);
      if (!exists) {
        dirsChanged = true;
        if (!dryRun) {
          await fs.ensureDir(fullDir);
        }
        createdDirectories.push(fullDir);
        actions.push({
          op: 'mkdir',
          targetPath: fullDir,
          status: dryRun ? 'will-do' : 'done',
        });
      } else {
        actions.push({
          op: 'mkdir',
          targetPath: fullDir,
          status: 'noop',
          reason: 'already-exists',
        });
      }
    }
  }

  return {
    projectPath,
    configPath,
    createdDirectories,
    changed: configChanged || dirsChanged,
    dryRun,
    actions,
  };
}

