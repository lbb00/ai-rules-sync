/**
 * Self-describing CLI schema introspection (`ais schema`, `ais --help --json`, `ais schema config`).
 * Generated directly from the live Commander command tree and adapter registry so it never drifts.
 */

import { Command } from 'commander';
import { adapterRegistry } from '../adapters/index.js';
import { BROADCAST_GROUPS, cliNameForTool } from '../adapters/cli-groups.js';
import { CURRENT_CONFIG_VERSION } from '../config-schema.js';
import { EXIT_CODES_SPEC } from './errors.js';

export interface OptionSchema {
  flags: string;
  short?: string;
  long?: string;
  description: string;
  required: boolean;
  mandatory: boolean;
  defaultValue?: unknown;
  variadic: boolean;
}

export interface ArgumentSchema {
  name: string;
  description: string;
  required: boolean;
  variadic: boolean;
  defaultValue?: unknown;
}

export interface CommandSchema {
  name: string;
  fullCommand: string;
  aliases: string[];
  description: string;
  arguments: ArgumentSchema[];
  options: OptionSchema[];
  supportsJson: boolean;
  supportsDryRun: boolean;
  mutates: boolean;
  subcommands?: CommandSchema[];
}

const READ_ONLY_COMMANDS = new Set([
  'list',
  'ls',
  'status',
  'env',
  'search',
  'check',
  'doctor',
  'schema',
  'skill',
  'completion',
  'show',
]);

function isMutatingCommand(name: string, parentPath: string[]): boolean {
  if (name === 'skill') return false; // read-only unless --install
  if (name === 'completion' && parentPath.length === 0) return false;
  if (READ_ONLY_COMMANDS.has(name)) return false;
  return true;
}

function serializeOptions(cmd: Command): OptionSchema[] {
  return cmd.options
    .filter(opt => !opt.hidden)
    .map(opt => ({
      flags: opt.flags,
      ...(opt.short ? { short: opt.short } : {}),
      ...(opt.long ? { long: opt.long } : {}),
      description: opt.description || '',
      required: Boolean(opt.required),
      mandatory: Boolean(opt.mandatory),
      ...(opt.defaultValue !== undefined ? { defaultValue: opt.defaultValue } : {}),
      variadic: Boolean(opt.variadic),
    }));
}

function serializeArguments(cmd: Command): ArgumentSchema[] {
  return cmd.registeredArguments.map(arg => ({
    name: arg.name(),
    description: arg.description || '',
    required: Boolean(arg.required),
    variadic: Boolean(arg.variadic),
    ...(arg.defaultValue !== undefined ? { defaultValue: arg.defaultValue } : {}),
  }));
}

function serializeCommand(cmd: Command, parentPath: string[], includeSubcommands = true): CommandSchema {
  const name = cmd.name();
  const fullParts = [...parentPath, name];
  const options = serializeOptions(cmd);
  const supportsJson = options.some(o => o.long === '--json') || name === 'schema';
  const supportsDryRun = options.some(o => o.long === '--dry-run');

  const visibleSubcommands = cmd.commands
    .filter(sub => !(sub as unknown as { _hidden?: boolean })._hidden && sub.name() !== '_complete')
    .sort((a, b) => a.name().localeCompare(b.name()));

  return {
    name,
    fullCommand: fullParts.join(' '),
    aliases: cmd.aliases(),
    description: cmd.description() || '',
    arguments: serializeArguments(cmd),
    options,
    supportsJson,
    supportsDryRun,
    mutates: isMutatingCommand(name, parentPath),
    ...(includeSubcommands && visibleSubcommands.length > 0
      ? { subcommands: visibleSubcommands.map(sub => serializeCommand(sub, fullParts, true)) }
      : {}),
  };
}

/**
 * Resolve a dot/space-separated command path (e.g. "skills add" or "cursor.rules.add")
 * against the Commander tree.
 */
function findCommandByPath(program: Command, commandPath: string[]): Command | null {
  let current: Command = program;
  for (const segment of commandPath) {
    const next = current.commands.find(
      c => c.name() === segment || c.aliases().includes(segment)
    );
    if (!next) return null;
    current = next;
  }
  return current;
}

export function buildCliSchema(
  program: Command,
  version: string,
  commandPath?: string[]
): Record<string, unknown> {
  if (commandPath && commandPath.length > 0) {
    const found = findCommandByPath(program, commandPath);
    if (!found) {
      return {
        ok: false,
        error: `Command "${commandPath.join(' ')}" not found.`,
      };
    }
    return {
      ok: true,
      schemaVersion: 1,
      name: program.name(),
      version,
      exitCodes: EXIT_CODES_SPEC,
      globalOptions: serializeOptions(program),
      command: serializeCommand(found, ['ais', ...commandPath.slice(0, -1)], true),
    };
  }

  // Group tools alphabetically by CLI name
  const toolMap = new Map<string, { cliName: string; tool: string; subtypes: string[] }>();
  for (const adapter of adapterRegistry.all()) {
    const cliName = cliNameForTool(adapter.tool);
    const existing = toolMap.get(cliName) ?? { cliName, tool: adapter.tool, subtypes: [] };
    if (!existing.subtypes.includes(adapter.subtype)) {
      existing.subtypes.push(adapter.subtype);
    }
    toolMap.set(cliName, existing);
  }
  const tools = Array.from(toolMap.values())
    .map(t => ({ ...t, subtypes: [...t.subtypes].sort((a, b) => a.localeCompare(b)) }))
    .sort((a, b) => a.cliName.localeCompare(b.cliName));

  const toolCliNameSet = new Set(tools.map(t => t.cliName));

  const broadcastGroups: Record<string, { subtypes: readonly string[]; tools: string[] }> = {};
  for (const groupName of Object.keys(BROADCAST_GROUPS).sort((a, b) => a.localeCompare(b))) {
    const subtypes = BROADCAST_GROUPS[groupName];
    const groupTools = Array.from(
      new Set(
        adapterRegistry
          .all()
          .filter(a => subtypes.includes(a.subtype))
          .map(a => cliNameForTool(a.tool))
      )
    ).sort((a, b) => a.localeCompare(b));
    broadcastGroups[groupName] = { subtypes, tools: groupTools };
  }

  const topCommands = program.commands
    .filter(cmd => {
      const hidden = Boolean((cmd as unknown as { _hidden?: boolean })._hidden);
      if (hidden || cmd.name() === '_complete') return false;
      // Fold per-tool groups into the `tools` array (they all share identical shape)
      return !toolCliNameSet.has(cmd.name());
    })
    .sort((a, b) => a.name().localeCompare(b.name()))
    .map(cmd => serializeCommand(cmd, ['ais'], true));

  return {
    ok: true,
    schemaVersion: 1,
    name: program.name(),
    version,
    description: program.description(),
    exitCodes: EXIT_CODES_SPEC,
    globalOptions: serializeOptions(program),
    commands: topCommands,
    broadcastGroups,
    tools,
    toolCommandPattern: 'ais <tool> <subtype> <add|remove|install|add-all|import> [args] [options]',
  };
}

export type ConfigSchemaKind = 'project' | 'user' | 'global' | 'repo';

export function buildConfigSchema(kind?: ConfigSchemaKind): Record<string, unknown> {
  const entryValueSchema = {
    oneOf: [
      { type: 'string', description: 'Git repository URL or local path.' },
      {
        type: 'object',
        required: ['url'],
        properties: {
          url: { type: 'string', description: 'Git repository URL or local path.' },
          rule: { type: 'string', description: 'Source entry name in the repository when aliased.' },
          targetDir: { type: 'string', description: 'Custom target directory override.' },
          linkMode: {
            type: 'string',
            enum: ['auto', 'symlink', 'junction', 'hardlink', 'copy'],
            description: 'Per-entry cross-platform link strategy override (default: auto).',
          },
        },
        additionalProperties: false,
      },
    ],
  };

  const sourceDirValueSchema = {
    oneOf: [
      { type: 'string', description: 'Relative source directory path in the rules repository.' },
      {
        type: 'object',
        required: ['dir'],
        properties: {
          mode: { type: 'string', enum: ['file', 'directory', 'hybrid'] },
          dir: { type: 'string' },
          sourceFile: { type: 'string' },
          sourceDir: { type: 'string' },
        },
        additionalProperties: false,
      },
    ],
  };

  const pluginEntrySchema = {
    oneOf: [
      { type: 'string', description: 'Local ESM path, file:// URL, or npm package specifier.' },
      {
        type: 'object',
        required: ['resolve'],
        properties: {
          resolve: { type: 'string', description: 'Local ESM path, file:// URL, or npm package specifier.' },
          options: { type: 'object', description: 'Optional plugin configuration object passed to factory/setup().' },
          enabled: { type: 'boolean', description: 'Set false to keep the plugin entry disabled.' },
        },
        additionalProperties: false,
      },
    ],
  };

  const projectSchema = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: 'ai-rules-sync project configuration (ai-rules-sync.json / ai-rules-sync.local.json)',
    type: 'object',
    properties: {
      version: {
        type: 'integer',
        const: CURRENT_CONFIG_VERSION,
        description: `Configuration schema version (currently ${CURRENT_CONFIG_VERSION}).`,
      },
      minAisVersion: {
        type: 'string',
        description: 'Optional minimum ais version required to consume this config.',
      },
      sourceDir: {
        type: 'object',
        description: 'Repository-level source directory mapping per tool (or "*" wildcard) and subtype.',
        additionalProperties: {
          type: 'object',
          additionalProperties: sourceDirValueSchema,
        },
      },
      plugins: {
        type: 'array',
        description: 'Optional ESM plugins (project ai-rules-sync.json plugins require --allow-plugins, AIS_ALLOW_PLUGINS=1, or ais plugin trust).',
        items: pluginEntrySchema,
      },
    },
    additionalProperties: {
      type: 'object',
      description: 'Per-tool (or "*") subtype dependency map.',
      additionalProperties: {
        type: 'object',
        additionalProperties: entryValueSchema,
      },
    },
  };

  const userSchema = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: 'ai-rules-sync user configuration (~/.config/ai-rules-sync/user.json)',
    type: 'object',
    properties: {
      version: {
        type: 'integer',
        const: CURRENT_CONFIG_VERSION,
      },
      minAisVersion: {
        type: 'string',
      },
      plugins: {
        type: 'array',
        description: 'Optional ESM plugins (user-level plugins are trusted by default).',
        items: pluginEntrySchema,
      },
    },
    additionalProperties: {
      type: 'object',
      additionalProperties: {
        type: 'object',
        additionalProperties: entryValueSchema,
      },
    },
  };

  const globalSchema = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: 'ai-rules-sync global CLI configuration (~/.config/ai-rules-sync/config.json)',
    type: 'object',
    properties: {
      version: {
        type: 'integer',
        const: CURRENT_CONFIG_VERSION,
      },
      currentRepo: {
        type: 'string',
        description: 'Active default rules repository name.',
      },
      repos: {
        type: 'object',
        additionalProperties: {
          type: 'object',
          required: ['name', 'url', 'path'],
          properties: {
            name: { type: 'string' },
            url: { type: 'string' },
            path: { type: 'string' },
            sourceDir: {
              type: 'object',
              additionalProperties: {
                type: 'object',
                additionalProperties: sourceDirValueSchema,
              },
            },
          },
          additionalProperties: false,
        },
      },
      profiles: {
        type: 'object',
        additionalProperties: {
          type: 'object',
          required: ['tools'],
          properties: {
            tools: {
              type: 'array',
              items: { type: 'string' },
              minItems: 1,
            },
          },
          additionalProperties: false,
        },
      },
      completionInstalled: { type: 'boolean' },
      userConfigPath: { type: 'string' },
    },
    additionalProperties: false,
  };

  const repoSchema = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: 'ai-rules-sync repository manifest (ai-rules-sync.json inside a rules repo)',
    type: 'object',
    properties: {
      version: { type: 'integer', const: CURRENT_CONFIG_VERSION },
      sourceDir: projectSchema.properties.sourceDir,
    },
    additionalProperties: true,
  };

  const map: Record<ConfigSchemaKind, Record<string, unknown>> = {
    project: projectSchema,
    user: userSchema,
    global: globalSchema,
    repo: repoSchema,
  };

  if (kind) {
    return {
      ok: true,
      schemaVersion: 1,
      kind,
      schema: map[kind],
    };
  }

  return {
    ok: true,
    schemaVersion: 1,
    schemas: map,
  };
}
