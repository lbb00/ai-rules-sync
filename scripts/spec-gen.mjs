#!/usr/bin/env node
/**
 * Unified single-protocol generator & drift checker for ai-rules-sync.
 *
 * Single sources of truth:
 *   1. spec/tools.json          -> src/generated/tools-protocol.generated.ts
 *                                  + README/README_ZH matrices
 *                                  + docs/(zh/)reference/supported-tools.md
 *                                  + docs/(zh/)tools/*.md per-tool path tables
 *   2. spec/config.schema.json  -> src/generated/config-protocol.generated.ts
 *                                  + docs/(zh/)reference/configuration.md tables
 *   3. spec/cli.json            -> src/generated/cli-protocol.generated.ts
 *                                  + docs/(zh/)reference/cli.md (commands, global options, exit codes, link modes)
 *                                  + README/README_ZH/ai-agents/link-modes/SKILL.md blocks
 *   4. src/plugins/types.ts &
 *      src/plugins/public.ts    -> docs/(zh/)guide/plugins.md API & lifecycle hook tables (TS Compiler API)
 *
 * Usage:
 *   node scripts/spec-gen.mjs           # validate + generate code & docs
 *   node scripts/spec-gen.mjs --check   # validate + fail (exit 1) on any code or doc drift
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const checkMode = process.argv.includes('--check');
const B = String.fromCharCode(96);

function readJson(relPath) {
  const abs = path.join(repoRoot, relPath);
  if (!fs.existsSync(abs)) {
    throw new Error('Missing protocol file: ' + relPath);
  }
  return JSON.parse(fs.readFileSync(abs, 'utf8'));
}

function stripMd(value) {
  return String(value).replace(/\*\*/g, '').trim();
}

function escapeCell(value) {
  return String(value).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

// ============================================================================
// 1. Validate spec/*.json protocols
// ============================================================================

function validateProtocols(toolsSpec, configSpec, cliSpec) {
  const errors = [];

  // --- spec/tools.json ---
  if (!Array.isArray(toolsSpec.tools) || toolsSpec.tools.length === 0) {
    errors.push('spec/tools.json: tools must be a non-empty array');
  } else {
    const seenTools = new Set();
    const seenCliNames = new Set();
    const seenAdapters = new Set();
    const validModes = new Set(['directory', 'file', 'hybrid']);

    for (let i = 0; i < toolsSpec.tools.length; i++) {
      const t = toolsSpec.tools[i];
      if (i > 0 && toolsSpec.tools[i - 1].tool.localeCompare(t.tool) >= 0) {
        errors.push('spec/tools.json: tools not strictly A-Z at index ' + i + ': "' + toolsSpec.tools[i - 1].tool + '" before "' + t.tool + '"');
      }
      if (seenTools.has(t.tool)) errors.push('spec/tools.json: duplicate tool "' + t.tool + '"');
      seenTools.add(t.tool);
      if (seenCliNames.has(t.cliName)) errors.push('spec/tools.json: duplicate cliName "' + t.cliName + '"');
      seenCliNames.add(t.cliName);

      if (!Array.isArray(t.adapters) || t.adapters.length === 0) {
        errors.push('spec/tools.json: tool "' + t.tool + '" has no adapters');
        continue;
      }
      for (let j = 0; j < t.adapters.length; j++) {
        const a = t.adapters[j];
        if (j > 0 && t.adapters[j - 1].subtype.localeCompare(a.subtype) >= 0) {
          errors.push('spec/tools.json: adapters for "' + t.tool + '" not strictly A-Z: "' + t.adapters[j - 1].subtype + '" before "' + a.subtype + '"');
        }
        if (seenAdapters.has(a.name)) errors.push('spec/tools.json: duplicate adapter name "' + a.name + '"');
        seenAdapters.add(a.name);
        if (!validModes.has(a.mode)) errors.push('spec/tools.json: invalid mode "' + a.mode + '" on "' + a.name + '"');
      }
    }
  }

  // --- spec/config.schema.json ---
  if (!configSpec.$schema || configSpec.type !== 'object' || !configSpec.properties || !configSpec.$defs) {
    errors.push('spec/config.schema.json: must be a valid JSON Schema object with $schema, properties, and $defs');
  }
  const configLinkModes = configSpec['x-linkModes'] ?? [];
  const cliLinkModes = (cliSpec.linkModes ?? []).map(m => m.mode);
  if (JSON.stringify(configLinkModes) !== JSON.stringify(cliLinkModes)) {
    errors.push('Protocol mismatch: spec/config.schema.json x-linkModes (' + JSON.stringify(configLinkModes) + ') != spec/cli.json linkModes (' + JSON.stringify(cliLinkModes) + ')');
  }

  // --- spec/cli.json ---
  if (!Array.isArray(cliSpec.exitCodes) || cliSpec.exitCodes.length === 0) {
    errors.push('spec/cli.json: exitCodes must be non-empty');
  } else {
    const seenCodes = new Set();
    const seenNames = new Set();
    for (let i = 0; i < cliSpec.exitCodes.length; i++) {
      const ec = cliSpec.exitCodes[i];
      if (i > 0 && cliSpec.exitCodes[i - 1].code >= ec.code) {
        errors.push('spec/cli.json: exitCodes not strictly ascending at code ' + ec.code);
      }
      if (seenCodes.has(ec.code)) errors.push('spec/cli.json: duplicate exitCode ' + ec.code);
      if (seenNames.has(ec.name)) errors.push('spec/cli.json: duplicate exitCode name "' + ec.name + '"');
      seenCodes.add(ec.code);
      seenNames.add(ec.name);
    }
  }

  if (!Array.isArray(cliSpec.commands) || cliSpec.commands.length === 0) {
    errors.push('spec/cli.json: commands must be non-empty');
  } else {
    const seenCmds = new Set();
    for (let i = 0; i < cliSpec.commands.length; i++) {
      const c = cliSpec.commands[i];
      if (i > 0 && cliSpec.commands[i - 1].name.localeCompare(c.name) >= 0) {
        errors.push('spec/cli.json: commands not strictly A-Z: "' + cliSpec.commands[i - 1].name + '" before "' + c.name + '"');
      }
      if (seenCmds.has(c.name)) errors.push('spec/cli.json: duplicate command "' + c.name + '"');
      seenCmds.add(c.name);
    }
  }

  const bgKeys = Object.keys(cliSpec.broadcastGroups ?? {});
  for (let i = 1; i < bgKeys.length; i++) {
    if (bgKeys[i - 1].localeCompare(bgKeys[i]) >= 0) {
      errors.push('spec/cli.json: broadcastGroups not strictly A-Z: "' + bgKeys[i - 1] + '" before "' + bgKeys[i] + '"');
    }
  }

  if (errors.length > 0) {
    console.error('[DRIFT DETECTED] Protocol validation failed:');
    for (const err of errors) console.error('  - ' + err);
    process.exit(1);
  }
}

// ============================================================================
// 2. Code generators (src/generated/*.generated.ts)
// ============================================================================

const GENERATED_BANNER = [
  '// ============================================================================',
  '// AUTO-GENERATED FILE — DO NOT EDIT DIRECTLY.',
  '// Source of truth: spec/*.json',
  '// Regenerate with: npm run spec:gen',
  '// Verify with:     npm run spec:check',
  '// ============================================================================',
  '',
].join('\n');

function generateToolsProtocolTs(toolsSpec) {
  const cliGroupMap = {};
  const flatAdapters = [];
  for (const t of toolsSpec.tools) {
    if (t.cliName !== t.tool) {
      cliGroupMap[t.cliName] = t.tool;
    }
    for (const a of t.adapters) {
      flatAdapters.push({
        name: a.name,
        tool: t.tool,
        cliName: t.cliName,
        subtype: a.subtype,
        configPath: a.configPath,
        defaultSourceDir: a.defaultSourceDir,
        targetDir: a.targetDir,
        ...(a.userTargetDir ? { userTargetDir: a.userTargetDir } : {}),
        mode: a.mode,
        ...(a.fileSuffixes ? { fileSuffixes: a.fileSuffixes } : {}),
        ...(a.hybridFileSuffixes ? { hybridFileSuffixes: a.hybridFileSuffixes } : {}),
      });
    }
  }
  const sortedCliGroupMap = Object.fromEntries(
    Object.keys(cliGroupMap).sort((a, b) => a.localeCompare(b)).map(k => [k, cliGroupMap[k]])
  );

  const toolsCompact = toolsSpec.tools.map(t => ({
    tool: t.tool,
    cliName: t.cliName,
    displayNameEn: t.displayNameEn,
    displayNameZh: t.displayNameZh,
    ...(t.docSlug ? { docSlug: t.docSlug } : {}),
    subtypes: t.adapters.map(a => a.subtype),
  }));

  return GENERATED_BANNER + [
    "export type SpecAdapterMode = 'directory' | 'file' | 'hybrid';",
    '',
    'export interface SpecAdapterDescriptor {',
    '  readonly name: string;',
    '  readonly tool: string;',
    '  readonly cliName: string;',
    '  readonly subtype: string;',
    '  readonly configPath: readonly string[];',
    '  readonly defaultSourceDir: string;',
    '  readonly targetDir: string;',
    '  readonly userTargetDir?: string;',
    '  readonly mode: SpecAdapterMode;',
    '  readonly fileSuffixes?: readonly string[];',
    '  readonly hybridFileSuffixes?: readonly string[];',
    '}',
    '',
    'export interface SpecToolDescriptor {',
    '  readonly tool: string;',
    '  readonly cliName: string;',
    '  readonly displayNameEn: string;',
    '  readonly displayNameZh: string;',
    '  readonly docSlug?: string;',
    '  readonly subtypes: readonly string[];',
    '}',
    '',
    '/** CLI group alias -> internal adapter.tool mapping (strictly A-Z). */',
    'export const SPEC_CLI_GROUP_TOOL_MAP: Readonly<Record<string, string>> = ' + JSON.stringify(sortedCliGroupMap, null, 2) + ';',
    '',
    '/** All supported tools declared in spec/tools.json (strictly A-Z). */',
    'export const SPEC_TOOLS: readonly SpecToolDescriptor[] = ' + JSON.stringify(toolsCompact, null, 2) + ';',
    '',
    '/** All adapter descriptors declared in spec/tools.json (strictly A-Z by tool, then subtype). */',
    'export const SPEC_ADAPTERS: readonly SpecAdapterDescriptor[] = ' + JSON.stringify(flatAdapters, null, 2) + ';',
    '',
    'export const SPEC_TOOL_COUNT = ' + toolsCompact.length + ' as const;',
    'export const SPEC_ADAPTER_COUNT = ' + flatAdapters.length + ' as const;',
    '',
    'export const SPEC_ADAPTER_BY_NAME: ReadonlyMap<string, SpecAdapterDescriptor> = new Map(',
    '  SPEC_ADAPTERS.map(adapter => [adapter.name, adapter])',
    ');',
    '',
  ].join('\n');
}

function stripXMeta(obj) {
  if (Array.isArray(obj)) return obj.map(stripXMeta);
  if (obj && typeof obj === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      if (k.startsWith('x-')) continue;
      out[k] = stripXMeta(v);
    }
    return out;
  }
  return obj;
}

function buildConfigSchemasFromSpec(configSpec) {
  const ver = configSpec['x-currentConfigVersion'] ?? 1;
  const entryValueSchema = stripXMeta(configSpec.$defs.RuleEntry);
  const sourceDirValueSchema = stripXMeta(configSpec.$defs.SourceDirValue);
  const pluginEntrySchema = stripXMeta(configSpec.$defs.PluginEntry);

  const sourceDirProp = {
    type: 'object',
    description: configSpec.properties.sourceDir.description,
    additionalProperties: {
      type: 'object',
      additionalProperties: sourceDirValueSchema,
    },
  };

  const projectSchema = {
    $schema: configSpec.$schema,
    title: configSpec.title,
    type: 'object',
    properties: {
      version: {
        type: 'integer',
        const: ver,
        description: configSpec.properties.version.description,
      },
      minAisVersion: {
        type: 'string',
        description: configSpec.properties.minAisVersion.description,
      },
      sourceDir: sourceDirProp,
      plugins: {
        type: 'array',
        description: configSpec.properties.plugins.description,
        items: pluginEntrySchema,
      },
    },
    additionalProperties: {
      type: 'object',
      description: configSpec.additionalProperties.description,
      additionalProperties: {
        type: 'object',
        additionalProperties: entryValueSchema,
      },
    },
  };

  const userSchema = {
    $schema: configSpec.$schema,
    title: 'ai-rules-sync user configuration (~/.config/ai-rules-sync/user.json)',
    type: 'object',
    properties: {
      version: { type: 'integer', const: ver },
      minAisVersion: { type: 'string' },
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
    $schema: configSpec.$schema,
    title: configSpec.$defs.GlobalConfig.title,
    type: 'object',
    properties: {
      version: { type: 'integer', const: ver },
      currentRepo: {
        type: 'string',
        description: configSpec.$defs.GlobalConfig.properties.currentRepo.description,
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
            tools: { type: 'array', items: { type: 'string' }, minItems: 1 },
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
    $schema: configSpec.$schema,
    title: 'ai-rules-sync repository manifest (ai-rules-sync.json inside a rules repo)',
    type: 'object',
    properties: {
      version: { type: 'integer', const: ver },
      sourceDir: sourceDirProp,
    },
    additionalProperties: true,
  };

  return { project: projectSchema, user: userSchema, global: globalSchema, repo: repoSchema };
}

function generateConfigProtocolTs(configSpec) {
  const ver = configSpec['x-currentConfigVersion'] ?? 1;
  const metadataKeys = configSpec['x-metadataKeys'] ?? ['$schema', 'version', 'minAisVersion', 'sourceDir', 'plugins'];
  const linkModes = configSpec['x-linkModes'] ?? ['auto', 'symlink', 'junction', 'hardlink', 'copy'];
  const schemas = buildConfigSchemasFromSpec(configSpec);

  return GENERATED_BANNER + [
    "export type ConfigSchemaKind = 'project' | 'user' | 'global' | 'repo';",
    '',
    'export interface ConfigValidationResult {',
    '  readonly valid: boolean;',
    '  readonly errors: readonly string[];',
    '}',
    '',
    'export const SPEC_CURRENT_CONFIG_VERSION = ' + ver + ' as const;',
    '',
    'export const SPEC_CONFIG_METADATA_KEYS = ' + JSON.stringify(metadataKeys) + ' as const;',
    '',
    'export const SPEC_CONFIG_LINK_MODES = ' + JSON.stringify(linkModes) + ' as const;',
    '',
    'export const SPEC_CONFIG_SCHEMAS: Readonly<Record<ConfigSchemaKind, Record<string, unknown>>> = ' + JSON.stringify(schemas, null, 2) + ';',
    '',
    'const VALID_LINK_MODE_SET = new Set<string>(SPEC_CONFIG_LINK_MODES);',
    "const VALID_SOURCE_DIR_MODES = new Set<string>(['file', 'directory', 'hybrid']);",
    'const METADATA_KEY_SET = new Set<string>(SPEC_CONFIG_METADATA_KEYS);',
    '',
    'function isPlainObject(v: unknown): v is Record<string, unknown> {',
    "  return typeof v === 'object' && v !== null && !Array.isArray(v);",
    '}',
    '',
    'function validateRuleEntry(value: unknown, pathLabel: string, errors: string[]): void {',
    "  if (typeof value === 'string') {",
    "    if (value.trim().length === 0) errors.push(pathLabel + ': string URL must not be empty');",
    '    return;',
    '  }',
    '  if (!isPlainObject(value)) {',
    "    errors.push(pathLabel + ': expected string or object RuleEntry');",
    '    return;',
    '  }',
    "  const allowed = new Set(['url', 'rule', 'targetDir', 'linkMode']);",
    '  for (const key of Object.keys(value)) {',
    "    if (!allowed.has(key)) errors.push(pathLabel + '.' + key + ': unexpected property on RuleEntry');",
    '  }',
    "  if (typeof value.url !== 'string' || value.url.trim().length === 0) {",
    "    errors.push(pathLabel + '.url: required non-empty string');",
    '  }',
    "  if (value.rule !== undefined && typeof value.rule !== 'string') {",
    "    errors.push(pathLabel + '.rule: must be a string');",
    '  }',
    "  if (value.targetDir !== undefined && typeof value.targetDir !== 'string') {",
    "    errors.push(pathLabel + '.targetDir: must be a string');",
    '  }',
    "  if (value.linkMode !== undefined && (typeof value.linkMode !== 'string' || !VALID_LINK_MODE_SET.has(value.linkMode))) {",
    "    errors.push(pathLabel + '.linkMode: invalid linkMode ' + JSON.stringify(value.linkMode));",
    '  }',
    '}',
    '',
    'function validateSourceDirMap(value: unknown, pathLabel: string, errors: string[]): void {',
    '  if (!isPlainObject(value)) {',
    "    errors.push(pathLabel + ': must be an object');",
    '    return;',
    '  }',
    '  for (const [toolKey, subMap] of Object.entries(value)) {',
    '    if (!isPlainObject(subMap)) {',
    "      errors.push(pathLabel + '.' + toolKey + ': must be an object');",
    '      continue;',
    '    }',
    '    for (const [subKey, entry] of Object.entries(subMap)) {',
    "      const p = pathLabel + '.' + toolKey + '.' + subKey;",
    "      if (typeof entry === 'string') continue;",
    '      if (!isPlainObject(entry)) {',
    "        errors.push(p + ': must be a string or SourceDirValue object');",
    '        continue;',
    '      }',
    "      const allowed = new Set(['mode', 'dir', 'sourceFile', 'sourceDir']);",
    '      for (const k of Object.keys(entry)) {',
    "        if (!allowed.has(k)) errors.push(p + '.' + k + ': unexpected property');",
    '      }',
    "      if (typeof entry.dir !== 'string') errors.push(p + '.dir: required string');",
    "      if (entry.mode !== undefined && (typeof entry.mode !== 'string' || !VALID_SOURCE_DIR_MODES.has(entry.mode))) {",
    "        errors.push(p + '.mode: invalid mode ' + JSON.stringify(entry.mode));",
    '      }',
    "      if (entry.sourceFile !== undefined && typeof entry.sourceFile !== 'string') errors.push(p + '.sourceFile: must be a string');",
    "      if (entry.sourceDir !== undefined && typeof entry.sourceDir !== 'string') errors.push(p + '.sourceDir: must be a string');",
    '    }',
    '  }',
    '}',
    '',
    'function validatePlugins(value: unknown, pathLabel: string, errors: string[]): void {',
    '  if (!Array.isArray(value)) {',
    "    errors.push(pathLabel + ': must be an array');",
    '    return;',
    '  }',
    '  for (let i = 0; i < value.length; i++) {',
    '    const item = value[i];',
    "    const p = pathLabel + '[' + i + ']';",
    "    if (typeof item === 'string') {",
    "      if (item.trim().length === 0) errors.push(p + ': plugin specifier must not be empty');",
    '      continue;',
    '    }',
    '    if (!isPlainObject(item)) {',
    "      errors.push(p + ': must be a string or PluginEntry object');",
    '      continue;',
    '    }',
    "    const allowed = new Set(['resolve', 'options', 'enabled']);",
    '    for (const k of Object.keys(item)) {',
    "      if (!allowed.has(k)) errors.push(p + '.' + k + ': unexpected property');",
    '    }',
    "    if (typeof item.resolve !== 'string' || item.resolve.trim().length === 0) {",
    "      errors.push(p + '.resolve: required non-empty string');",
    '    }',
    '    if (item.options !== undefined && !isPlainObject(item.options)) {',
    "      errors.push(p + '.options: must be an object');",
    '    }',
    "    if (item.enabled !== undefined && typeof item.enabled !== 'boolean') {",
    "      errors.push(p + '.enabled: must be a boolean');",
    '    }',
    '  }',
    '}',
    '',
    '/**',
    ' * Lightweight zero-dependency structural validator generated from spec/config.schema.json.',
    ' */',
    "export function validateConfigDocument(doc: unknown, kind: ConfigSchemaKind = 'project'): ConfigValidationResult {",
    '  const errors: string[] = [];',
    '  if (!isPlainObject(doc)) {',
    "    return { valid: false, errors: ['root: config document must be a JSON object'] };",
    '  }',
    '',
    '  if (doc.version !== undefined) {',
    "    if (typeof doc.version !== 'number' || !Number.isInteger(doc.version) || doc.version !== SPEC_CURRENT_CONFIG_VERSION) {",
    "      errors.push('version: expected integer ' + SPEC_CURRENT_CONFIG_VERSION + ', got ' + JSON.stringify(doc.version));",
    '    }',
    '  }',
    '',
    "  if (kind === 'global') {",
    "    const allowed = new Set(['$schema', 'version', 'currentRepo', 'repos', 'profiles', 'completionInstalled', 'userConfigPath']);",
    '    for (const k of Object.keys(doc)) {',
    "      if (!allowed.has(k)) errors.push(k + ': unexpected property in global config');",
    '    }',
    "    if (doc.currentRepo !== undefined && typeof doc.currentRepo !== 'string') errors.push('currentRepo: must be a string');",
    "    if (doc.completionInstalled !== undefined && typeof doc.completionInstalled !== 'boolean') errors.push('completionInstalled: must be a boolean');",
    "    if (doc.userConfigPath !== undefined && typeof doc.userConfigPath !== 'string') errors.push('userConfigPath: must be a string');",
    '    if (doc.repos !== undefined) {',
    "      if (!isPlainObject(doc.repos)) errors.push('repos: must be an object');",
    '      else {',
    '        for (const [repoKey, repoVal] of Object.entries(doc.repos)) {',
    "          if (!isPlainObject(repoVal)) { errors.push('repos.' + repoKey + ': must be an object'); continue; }",
    "          for (const req of ['name', 'url', 'path'] as const) {",
    "            if (typeof repoVal[req] !== 'string') errors.push('repos.' + repoKey + '.' + req + ': required string');",
    '          }',
    "          if (repoVal.sourceDir !== undefined) validateSourceDirMap(repoVal.sourceDir, 'repos.' + repoKey + '.sourceDir', errors);",
    '        }',
    '      }',
    '    }',
    '    if (doc.profiles !== undefined) {',
    "      if (!isPlainObject(doc.profiles)) errors.push('profiles: must be an object');",
    '      else {',
    '        for (const [pKey, pVal] of Object.entries(doc.profiles)) {',
    "          if (!isPlainObject(pVal) || !Array.isArray(pVal.tools) || pVal.tools.length === 0 || !pVal.tools.every(t => typeof t === 'string')) {",
    "            errors.push('profiles.' + pKey + '.tools: required non-empty string array');",
    '          }',
    '        }',
    '      }',
    '    }',
    '    return { valid: errors.length === 0, errors };',
    '  }',
    '',
    "  if (doc.$schema !== undefined && typeof doc.$schema !== 'string') errors.push('$schema: must be a string');",
    "  if (doc.requiresAis !== undefined && typeof doc.requiresAis !== 'string') errors.push('requiresAis: must be a string');",
    "  if (doc.rootPath !== undefined && typeof doc.rootPath !== 'string') errors.push('rootPath: must be a string');",
    "  if (doc.minAisVersion !== undefined && typeof doc.minAisVersion !== 'string') errors.push('minAisVersion: must be a string');",
    "  if (doc.sourceDir !== undefined) validateSourceDirMap(doc.sourceDir, 'sourceDir', errors);",
    "  if (doc.plugins !== undefined) validatePlugins(doc.plugins, 'plugins', errors);",
    '',
    "  if (kind === 'project' || kind === 'user') {",
    '    for (const [key, val] of Object.entries(doc)) {',
    '      if (METADATA_KEY_SET.has(key)) continue;',
    '      if (!isPlainObject(val)) {',
    "        errors.push(key + ': expected per-tool subtype map object');",
    '        continue;',
    '      }',
    '      for (const [subKey, entriesMap] of Object.entries(val)) {',
    '        if (!isPlainObject(entriesMap)) {',
    "          errors.push(key + '.' + subKey + ': expected entry map object');",
    '          continue;',
    '        }',
    '        for (const [entryName, entryVal] of Object.entries(entriesMap)) {',
    "          validateRuleEntry(entryVal, key + '.' + subKey + '.' + entryName, errors);",
    '        }',
    '      }',
    '    }',
    '  }',
    '',
    '  return { valid: errors.length === 0, errors };',
    '}',
    '',
  ].join('\n');
}

function generateCliProtocolTs(cliSpec) {
  const exitCodesSimple = cliSpec.exitCodes.map(e => ({
    code: e.code,
    name: e.name,
    description: e.descriptionEn,
  }));
  const linkModeNames = cliSpec.linkModes.map(m => m.mode);
  const globalOpts = cliSpec.globalOptions.map(o => ({
    flags: o.flags,
    ...(o.short ? { short: o.short } : {}),
    ...(o.long ? { long: o.long } : {}),
    required: o.required,
    description: o.descriptionEn,
  }));
  const cmdSummaries = cliSpec.commands.map(c => ({
    name: c.name,
    aliases: c.aliases,
    description: c.descriptionEn,
    supportsJson: c.supportsJson,
    supportsDryRun: c.supportsDryRun,
    mutates: c.mutates,
    subcommands: (c.subcommands ?? []).map(sc => sc.name),
  }));

  return GENERATED_BANNER + [
    'export interface SpecExitCode {',
    '  readonly code: 0 | 1 | 2 | 3 | 4;',
    '  readonly name: string;',
    '  readonly description: string;',
    '}',
    '',
    'export interface SpecGlobalOption {',
    '  readonly flags: string;',
    '  readonly short?: string;',
    '  readonly long?: string;',
    '  readonly required: boolean;',
    '  readonly description: string;',
    '}',
    '',
    'export interface SpecCommandSummary {',
    '  readonly name: string;',
    '  readonly aliases: readonly string[];',
    '  readonly description: string;',
    '  readonly supportsJson: boolean;',
    '  readonly supportsDryRun: boolean;',
    '  readonly mutates: boolean;',
    '  readonly subcommands: readonly string[];',
    '}',
    '',
    'export const SPEC_EXIT_CODES: readonly SpecExitCode[] = ' + JSON.stringify(exitCodesSimple, null, 2) + ';',
    '',
    'export const SPEC_CLI_LINK_MODES = ' + JSON.stringify(linkModeNames) + ' as const;',
    '',
    'export const SPEC_GLOBAL_OPTIONS: readonly SpecGlobalOption[] = ' + JSON.stringify(globalOpts, null, 2) + ';',
    '',
    'export const SPEC_BROADCAST_GROUPS: Readonly<Record<string, readonly string[]>> = ' + JSON.stringify(cliSpec.broadcastGroups, null, 2) + ';',
    '',
    'export const SPEC_CLI_COMMANDS: readonly SpecCommandSummary[] = ' + JSON.stringify(cmdSummaries, null, 2) + ';',
    '',
  ].join('\n');
}

// ============================================================================
// 3. Doc block renderers (Tools, Config, CLI, Plugin API via TS Compiler API)
// ============================================================================

const MATRIX_ASSET_TYPES = ['rules', 'skills', 'commands', 'agents', 'AGENTS.md', 'tools', 'prompts', 'instructions'];
const TYPE_TO_COLUMN = {
  'Rules': 'rules',
  'Skills': 'skills',
  'Commands': 'commands',
  'Subagents': 'agents',
  'Agents': 'agents',
  'CLAUDE.md': 'AGENTS.md',
  'GEMINI.md': 'AGENTS.md',
  'Tools': 'tools',
  'Prompts': 'prompts',
  'Instructions': 'instructions',
  'Workflows': 'commands',
  'CODEBUDDY.md': 'AGENTS.md',
  '**AGENTS.md**': 'AGENTS.md',
  'AGENTS.md': 'AGENTS.md',
  'QWEN.md': 'AGENTS.md',
  'CONVENTIONS.md': 'AGENTS.md',
};

function flattenToolEntriesForDocs(toolsSpec) {
  const entries = [];
  for (const t of toolsSpec.tools) {
    for (const a of t.adapters) {
      entries.push({
        tool: t.tool,
        cliName: t.cliName,
        toolEn: t.displayNameEn,
        toolZh: t.displayNameZh,
        subtype: a.subtype,
        typeEn: a.typeEn,
        typeZh: a.typeZh,
        mode: a.mode,
        pathEn: a.pathEn,
        pathZh: a.pathZh,
        targetDir: a.targetDir,
        userTargetDir: a.userTargetDir,
        suffix: a.suffix,
        docUrl: a.docUrl,
        docLabelEn: a.docLabelEn,
        docLabelZh: a.docLabelZh,
        noteEn: a.noteEn,
        noteZh: a.noteZh,
      });
    }
  }
  return entries.sort(
    (a, b) =>
      stripMd(a.toolEn).localeCompare(stripMd(b.toolEn), 'en', { sensitivity: 'base' }) ||
      stripMd(a.typeEn).localeCompare(stripMd(b.typeEn), 'en', { sensitivity: 'base' })
  );
}

function formatPathCell(pathValue) {
  if (pathValue.includes(' (root)')) return B + pathValue.replace(' (root)', '') + B + ' (root)';
  if (pathValue.includes('（根目录）')) return B + pathValue.replace('（根目录）', '') + B + '（根目录）';
  return B + pathValue + B;
}

function formatSuffixCell(suffixValue) {
  if (!suffixValue || suffixValue === '-') return '—';
  const parts = suffixValue.split(',').map(p => p.trim()).filter(Boolean);
  return parts.length === 0 ? '—' : parts.map(p => B + p + B).join(', ');
}

function renderToolsMatrix(entries, lang) {
  const headers = lang === 'en' ? ['Tool', ...MATRIX_ASSET_TYPES] : ['工具', ...MATRIX_ASSET_TYPES];
  const header = '| ' + headers.join(' | ') + ' |';
  const sep = '|' + headers.map((_, i) => (i === 0 ? ':---' : ':---:')).join('|') + '|';
  const toolMap = new Map();
  for (const entry of entries) {
    const toolKey = lang === 'en' ? entry.toolEn : entry.toolZh;
    const col = TYPE_TO_COLUMN[entry.typeEn];
    if (!toolMap.has(toolKey)) toolMap.set(toolKey, {});
    if (col) toolMap.get(toolKey)[col] = true;
  }
  const rows = [];
  for (const [tool, types] of toolMap) {
    const cells = [tool, ...MATRIX_ASSET_TYPES.map(t => (types[t] ? '✅' : '—'))];
    rows.push('| ' + cells.join(' | ') + ' |');
  }
  return [header, sep, ...rows].join('\n');
}

function renderToolsRefTable(entries, lang) {
  if (lang === 'en') {
    return [
      '| Tool | Type | Mode | Default Source Directory | File Suffixes | Docs |',
      '|------|------|------|--------------------------|---------------|------|',
      ...entries.map(e => '| ' + e.toolEn + ' | ' + e.typeEn + ' | ' + e.mode + ' | ' + formatPathCell(e.pathEn) + ' | ' + formatSuffixCell(e.suffix) + ' | [→](' + e.docUrl + ') |'),
    ].join('\n');
  }
  return [
    '| 工具 | 类型 | 模式 | 默认源目录 | 文件后缀 | 文档 |',
    '|------|------|------|------------|----------|------|',
    ...entries.map(e => '| ' + e.toolZh + ' | ' + e.typeZh + ' | ' + e.mode + ' | ' + formatPathCell(e.pathZh) + ' | ' + formatSuffixCell(e.suffix) + ' | [→](' + e.docUrl + ') |'),
  ].join('\n');
}

function renderPerToolPathsTable(toolObj, lang) {
  const rows = toolObj.adapters.map(a => {
    const type = lang === 'en' ? a.typeEn : a.typeZh;
    const dir = formatPathCell(lang === 'en' ? a.pathEn : a.pathZh);
    const userDir = a.userTargetDir ? B + '~/' + a.userTargetDir + B : '—';
    const suffix = formatSuffixCell(a.suffix);
    const docLabel = lang === 'en' ? (a.docLabelEn || 'Docs') : (a.docLabelZh || '文档');
    return '| ' + type + ' | ' + B + a.subtype + B + ' | ' + a.mode + ' | ' + dir + ' | ' + userDir + ' | ' + suffix + ' | [' + docLabel + '](' + a.docUrl + ') |';
  });
  if (lang === 'en') {
    return [
      '| Type | Subtype | Mode | Project Path | User Path Override | File Suffixes | Docs |',
      '|---|---|---|---|---|---|---|',
      ...rows,
    ].join('\n');
  }
  return [
    '| 类型 | 子类型 | 模式 | 项目路径 | 用户级路径覆盖 | 文件后缀 | 文档 |',
    '|---|---|---|---|---|---|---|',
    ...rows,
  ].join('\n');
}

function renderConfigReference(configSpec, lang) {
  const isEn = lang === 'en';
  const topRows = [];
  for (const [key, prop] of Object.entries(configSpec.properties)) {
    const typeStr = prop.type + (prop.const !== undefined ? ' (const: ' + prop.const + ')' : '');
    const defStr = prop['x-default'] ? B + prop['x-default'] + B : '—';
    const desc = escapeCell(isEn ? prop.description : (prop['x-description-zh'] ?? prop.description));
    topRows.push('| ' + B + key + B + ' | ' + B + typeStr + B + ' | ' + defStr + ' | ' + desc + ' |');
  }
  const addDesc = escapeCell(isEn ? configSpec.additionalProperties.description : (configSpec.additionalProperties['x-description-zh'] ?? configSpec.additionalProperties.description));
  topRows.push('| ' + B + '<tool>' + B + ' / ' + B + '*' + B + ' | ' + B + 'Record<subtype, Record<name, RuleEntry>>' + B + ' | — | ' + addDesc + ' |');

  const ruleObj = configSpec.$defs.RuleEntry.oneOf[1];
  const ruleRows = Object.entries(ruleObj.properties).map(([key, prop]) => {
    const req = (ruleObj.required ?? []).includes(key) ? (isEn ? 'Yes' : '是') : (isEn ? 'No' : '否');
    const typeStr = prop.enum ? prop.enum.map(v => '"' + v + '"').join(' \\| ') : prop.type;
    const desc = escapeCell(isEn ? prop.description : (prop['x-description-zh'] ?? prop.description));
    return '| ' + B + key + B + ' | ' + B + typeStr + B + ' | ' + req + ' | ' + desc + ' |';
  });

  const pluginObj = configSpec.$defs.PluginEntry.oneOf[1];
  const pluginRows = Object.entries(pluginObj.properties).map(([key, prop]) => {
    const req = (pluginObj.required ?? []).includes(key) ? (isEn ? 'Yes' : '是') : (isEn ? 'No' : '否');
    const desc = escapeCell(isEn ? prop.description : (prop['x-description-zh'] ?? prop.description));
    return '| ' + B + key + B + ' | ' + B + prop.type + B + ' | ' + req + ' | ' + desc + ' |';
  });

  if (isEn) {
    return [
      '#### Top-Level Fields (' + B + 'ai-rules-sync.json' + B + ' / ' + B + 'ai-rules-sync.local.json' + B + ' / ' + B + 'user.json' + B + ')',
      '',
      '| Field | Type | Default | Description |',
      '|---|---|---|---|',
      ...topRows,
      '',
      '#### ' + B + 'RuleEntry' + B + ' Object Fields (or shorthand string URL)',
      '',
      '| Field | Type | Required | Description |',
      '|---|---|---|---|',
      ...ruleRows,
      '',
      '#### ' + B + 'PluginEntry' + B + ' Object Fields (or shorthand string specifier)',
      '',
      '| Field | Type | Required | Description |',
      '|---|---|---|---|',
      ...pluginRows,
    ].join('\n');
  }

  return [
    '#### 顶层字段（' + B + 'ai-rules-sync.json' + B + ' / ' + B + 'ai-rules-sync.local.json' + B + ' / ' + B + 'user.json' + B + '）',
    '',
    '| 字段 | 类型 | 默认值 | 说明 |',
    '|---|---|---|---|',
    ...topRows,
    '',
    '#### ' + B + 'RuleEntry' + B + ' 对象字段（或简写字符串 URL）',
    '',
    '| 字段 | 类型 | 必填 | 说明 |',
    '|---|---|---|---|',
    ...ruleRows,
    '',
    '#### ' + B + 'PluginEntry' + B + ' 对象字段（或简写字符串标识符）',
    '',
    '| 字段 | 类型 | 必填 | 说明 |',
    '|---|---|---|---|',
    ...pluginRows,
  ].join('\n');
}

function renderCliTables(cliSpec) {
  const exitCodesEn = [
    '| Exit Code | Name | Meaning |',
    '|---:|---|---|',
    ...cliSpec.exitCodes.map(e => '| ' + B + e.code + B + ' | ' + B + e.name + B + ' | ' + e.descriptionEn + ' |'),
  ].join('\n');

  const exitCodesZh = [
    '| 退出码 | 名称 | 含义 |',
    '|---:|---|---|',
    ...cliSpec.exitCodes.map(e => '| ' + B + e.code + B + ' | ' + B + e.name + B + ' | ' + e.descriptionZh + ' |'),
  ].join('\n');

  const linkModesEn = [
    '| Value | Behavior |',
    '|---|---|',
    ...cliSpec.linkModes.map(m => '| ' + B + m.mode + B + (m.default ? ' *(default)*' : '') + ' | ' + m.descriptionEn + ' |'),
  ].join('\n');

  const linkModesZh = [
    '| 取值 | 行为 |',
    '|---|---|',
    ...cliSpec.linkModes.map(m => '| ' + B + m.mode + B + (m.default ? ' *（默认）*' : '') + ' | ' + m.descriptionZh + ' |'),
  ].join('\n');

  const globalOptionsEn = [
    '| Flag | Description |',
    '|---|---|',
    ...cliSpec.globalOptions.map(o => '| ' + B + o.flags + B + ' | ' + escapeCell(o.descriptionEn) + ' |'),
  ].join('\n');

  const globalOptionsZh = [
    '| 选项 | 说明 |',
    '|---|---|',
    ...cliSpec.globalOptions.map(o => '| ' + B + o.flags + B + ' | ' + escapeCell(o.descriptionZh) + ' |'),
  ].join('\n');

  const commandsEn = [
    '| Command | Subcommands | ' + B + '--json' + B + ' | ' + B + '--dry-run' + B + ' | Description |',
    '|---|---|:---:|:---:|---|',
    ...cliSpec.commands.map(c => {
      const subs = (c.subcommands ?? []).map(s => B + s.name + B).join(', ') || '—';
      const alias = c.aliases?.length ? ' (' + c.aliases.map(a => B + a + B).join(', ') + ')' : '';
      return '| ' + B + 'ais ' + c.name + B + alias + ' | ' + subs + ' | ' + (c.supportsJson ? '✅' : '—') + ' | ' + (c.supportsDryRun ? '✅' : '—') + ' | ' + escapeCell(c.descriptionEn) + ' |';
    }),
  ].join('\n');

  const commandsZh = [
    '| 命令 | 子命令 | ' + B + '--json' + B + ' | ' + B + '--dry-run' + B + ' | 说明 |',
    '|---|---|:---:|:---:|---|',
    ...cliSpec.commands.map(c => {
      const subs = (c.subcommands ?? []).map(s => B + s.name + B).join(', ') || '—';
      const alias = c.aliases?.length ? '（' + c.aliases.map(a => B + a + B).join(', ') + '）' : '';
      return '| ' + B + 'ais ' + c.name + B + alias + ' | ' + subs + ' | ' + (c.supportsJson ? '✅' : '—') + ' | ' + (c.supportsDryRun ? '✅' : '—') + ' | ' + escapeCell(c.descriptionZh) + ' |';
    }),
  ].join('\n');

  return {
    EXIT_CODES_EN: exitCodesEn,
    EXIT_CODES_ZH: exitCodesZh,
    LINK_MODES_EN: linkModesEn,
    LINK_MODES_ZH: linkModesZh,
    CLI_GLOBAL_OPTIONS_EN: globalOptionsEn,
    CLI_GLOBAL_OPTIONS_ZH: globalOptionsZh,
    CLI_COMMANDS_EN: commandsEn,
    CLI_COMMANDS_ZH: commandsZh,
  };
}

// ============================================================================
// 4. Plugin Public API & Lifecycle Hooks extractor (TS Compiler API)
// ============================================================================

function extractPluginApiDocs() {
  const typesPath = path.join(repoRoot, 'src/plugins/types.ts');
  const publicPath = path.join(repoRoot, 'src/plugins/public.ts');
  const typesText = fs.readFileSync(typesPath, 'utf8');
  const publicText = fs.readFileSync(publicPath, 'utf8');
  const typesSf = ts.createSourceFile('src/plugins/types.ts', typesText, ts.ScriptTarget.ES2022, true);
  const publicSf = ts.createSourceFile('src/plugins/public.ts', publicText, ts.ScriptTarget.ES2022, true);

  const publicExports = new Set();
  function collectPublicExports(node) {
    if (ts.isExportDeclaration(node) && node.exportClause && ts.isNamedExports(node.exportClause)) {
      for (const el of node.exportClause.elements) {
        publicExports.add(el.name.text);
      }
    } else if (ts.isFunctionDeclaration(node) && node.name && node.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) {
      publicExports.add(node.name.text);
    }
    ts.forEachChild(node, collectPublicExports);
  }
  collectPublicExports(publicSf);

  const apiSymbols = [];
  const lifecycleHooks = [];

  function printNode(node, sf) {
    return node.getText(sf).replace(/\s+/g, ' ').trim();
  }

  for (const stmt of typesSf.statements) {
    if (ts.isInterfaceDeclaration(stmt) && publicExports.has(stmt.name.text)) {
      const name = stmt.name.text;
      const members = stmt.members
        .filter(m => ts.isPropertySignature(m) || ts.isMethodSignature(m))
        .map(m => m.name.getText(typesSf) + (m.questionToken ? '?' : ''));
      apiSymbols.push({ name, kind: 'interface', summary: members.join(', ') });

      if (name === 'AisLifecycleHooks') {
        for (const m of stmt.members) {
          if (ts.isMethodSignature(m)) {
            const hookName = m.name.getText(typesSf);
            const sig = printNode(m, typesSf);
            const phase = hookName.startsWith('before') ? 'before' : 'after';
            const cmd = hookName.replace(/^(before|after)/, '').toLowerCase();
            lifecycleHooks.push({ hookName, phase, cmd, sig });
          }
        }
      }
    } else if (ts.isTypeAliasDeclaration(stmt) && publicExports.has(stmt.name.text)) {
      apiSymbols.push({
        name: stmt.name.text,
        kind: 'type',
        summary: printNode(stmt.type, typesSf),
      });
    }
  }

  for (const stmt of publicSf.statements) {
    if (ts.isFunctionDeclaration(stmt) && stmt.name?.text === 'definePlugin') {
      apiSymbols.push({
        name: 'definePlugin',
        kind: 'function',
        summary: '(plugin: AisPlugin) => AisPlugin',
      });
    }
  }

  apiSymbols.sort((a, b) => a.name.localeCompare(b.name));

  const apiEn = [
    '| Export (' + B + 'ai-rules-sync/plugin' + B + ') | Kind | Signature / Fields |',
    '|---|---|---|',
    ...apiSymbols.map(s => '| ' + B + s.name + B + ' | ' + B + s.kind + B + ' | ' + B + escapeCell(s.summary) + B + ' |'),
  ].join('\n');

  const apiZh = [
    '| 导出符号（' + B + 'ai-rules-sync/plugin' + B + '） | 类型 | 签名 / 字段 |',
    '|---|---|---|',
    ...apiSymbols.map(s => '| ' + B + s.name + B + ' | ' + B + s.kind + B + ' | ' + B + escapeCell(s.summary) + B + ' |'),
  ].join('\n');

  const hooksEn = [
    '| Hook | Command | Phase | Can Cancel (' + B + 'PLUGIN_ABORTED' + B + ') | Signature |',
    '|---|---|---|:---:|---|',
    ...lifecycleHooks.map(h => '| ' + B + h.hookName + B + ' | ' + B + h.cmd + B + ' | ' + B + h.phase + B + ' | ' + (h.phase === 'before' ? '✅' : '—') + ' | ' + B + escapeCell(h.sig) + B + ' |'),
  ].join('\n');

  const hooksZh = [
    '| 钩子 | 命令 | 阶段 | 可中止（' + B + 'PLUGIN_ABORTED' + B + '） | 签名 |',
    '|---|---|---|:---:|---|',
    ...lifecycleHooks.map(h => '| ' + B + h.hookName + B + ' | ' + B + h.cmd + B + ' | ' + B + h.phase + B + ' | ' + (h.phase === 'before' ? '✅' : '—') + ' | ' + B + escapeCell(h.sig) + B + ' |'),
  ].join('\n');

  return {
    PLUGIN_API_EN: apiEn,
    PLUGIN_API_ZH: apiZh,
    PLUGIN_HOOKS_EN: hooksEn,
    PLUGIN_HOOKS_ZH: hooksZh,
  };
}

// ============================================================================
// 5. File writer & marker updater (supports --check drift detection)
// ============================================================================

const drifted = [];
let updatedCount = 0;

function syncWholeFile(relPath, expectedContent) {
  const abs = path.join(repoRoot, relPath);
  const exists = fs.existsSync(abs);
  const current = exists ? fs.readFileSync(abs, 'utf8') : null;
  if (current === expectedContent) return;
  if (checkMode) {
    drifted.push(relPath + ' (generated file out of sync with spec/)');
  } else {
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, expectedContent, 'utf8');
    updatedCount++;
  }
}

function replaceBlock(text, startMarker, endMarker, body, relPath) {
  const startIdx = text.indexOf(startMarker);
  const endIdx = text.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error('Missing or malformed marker pair "' + startMarker + '" in ' + relPath);
  }
  const before = text.slice(0, startIdx + startMarker.length);
  const after = text.slice(endIdx);
  return before + '\n' + body + '\n' + after;
}

function syncMarkedBlocks(relPath, replacements) {
  const abs = path.join(repoRoot, relPath);
  if (!fs.existsSync(abs)) {
    throw new Error('Target doc file missing: ' + relPath);
  }
  const original = fs.readFileSync(abs, 'utf8');
  let next = original;
  for (const { start, end, body } of replacements) {
    next = replaceBlock(next, start, end, body, relPath);
  }
  if (next === original) return;
  if (checkMode) {
    drifted.push(relPath + ' (doc block out of sync with spec/)');
  } else {
    fs.writeFileSync(abs, next, 'utf8');
    updatedCount++;
  }
}

const autoPair = (name, body) => ({
  start: '<!-- AUTO-GENERATED:' + name + ' START -->',
  end: '<!-- AUTO-GENERATED:' + name + ' END -->',
  body,
});

// ============================================================================
// Main execution
// ============================================================================

const toolsSpec = readJson('spec/tools.json');
const configSpec = readJson('spec/config.schema.json');
const cliSpec = readJson('spec/cli.json');

validateProtocols(toolsSpec, configSpec, cliSpec);

// 1) Generate TypeScript code modules from spec/
syncWholeFile('src/generated/tools-protocol.generated.ts', generateToolsProtocolTs(toolsSpec));
syncWholeFile('src/generated/config-protocol.generated.ts', generateConfigProtocolTs(configSpec));
syncWholeFile('src/generated/cli-protocol.generated.ts', generateCliProtocolTs(cliSpec));

// 2) Render & sync tool matrices + supported-tools reference tables
const flatEntries = flattenToolEntriesForDocs(toolsSpec);
const cliBlocks = renderCliTables(cliSpec);
const configEn = renderConfigReference(configSpec, 'en');
const configZh = renderConfigReference(configSpec, 'zh');
const pluginBlocks = extractPluginApiDocs();

syncMarkedBlocks('README.md', [
  { start: '<!-- SUPPORTED_TOOLS_TABLE:START -->', end: '<!-- SUPPORTED_TOOLS_TABLE:END -->', body: renderToolsMatrix(flatEntries, 'en') },
  autoPair('EXIT_CODES_EN', cliBlocks.EXIT_CODES_EN),
  autoPair('LINK_MODES_EN', cliBlocks.LINK_MODES_EN),
]);

syncMarkedBlocks('README_ZH.md', [
  { start: '<!-- SUPPORTED_TOOLS_TABLE:START -->', end: '<!-- SUPPORTED_TOOLS_TABLE:END -->', body: renderToolsMatrix(flatEntries, 'zh') },
  autoPair('EXIT_CODES_ZH', cliBlocks.EXIT_CODES_ZH),
  autoPair('LINK_MODES_ZH', cliBlocks.LINK_MODES_ZH),
]);

syncMarkedBlocks('docs/reference/supported-tools.md', [
  { start: '<!-- REF_TABLE:START -->', end: '<!-- REF_TABLE:END -->', body: renderToolsRefTable(flatEntries, 'en') },
]);

syncMarkedBlocks('docs/zh/reference/supported-tools.md', [
  { start: '<!-- REF_TABLE:START -->', end: '<!-- REF_TABLE:END -->', body: renderToolsRefTable(flatEntries, 'zh') },
]);

// 3) Sync per-tool asset path tables in all existing docs/tools/*.md & docs/zh/tools/*.md
let toolPagesChecked = 0;
for (const t of toolsSpec.tools) {
  if (!t.docSlug) continue;
  const enPath = 'docs/tools/' + t.docSlug + '.md';
  const zhPath = 'docs/zh/tools/' + t.docSlug + '.md';
  const markerName = 'TOOL_PATHS:' + t.tool;
  if (fs.existsSync(path.join(repoRoot, enPath))) {
    syncMarkedBlocks(enPath, [autoPair(markerName, renderPerToolPathsTable(t, 'en'))]);
    toolPagesChecked++;
  }
  if (fs.existsSync(path.join(repoRoot, zhPath))) {
    syncMarkedBlocks(zhPath, [autoPair(markerName, renderPerToolPathsTable(t, 'zh'))]);
    toolPagesChecked++;
  }
}

// 4) Sync CLI reference & guide blocks
syncMarkedBlocks('docs/reference/cli.md', [
  autoPair('CLI_GLOBAL_OPTIONS_EN', cliBlocks.CLI_GLOBAL_OPTIONS_EN),
  autoPair('CLI_COMMANDS_EN', cliBlocks.CLI_COMMANDS_EN),
  autoPair('EXIT_CODES_EN', cliBlocks.EXIT_CODES_EN),
  autoPair('LINK_MODES_EN', cliBlocks.LINK_MODES_EN),
]);

syncMarkedBlocks('docs/zh/reference/cli.md', [
  autoPair('CLI_GLOBAL_OPTIONS_ZH', cliBlocks.CLI_GLOBAL_OPTIONS_ZH),
  autoPair('CLI_COMMANDS_ZH', cliBlocks.CLI_COMMANDS_ZH),
  autoPair('EXIT_CODES_ZH', cliBlocks.EXIT_CODES_ZH),
  autoPair('LINK_MODES_ZH', cliBlocks.LINK_MODES_ZH),
]);

syncMarkedBlocks('docs/guide/ai-agents.md', [autoPair('EXIT_CODES_EN', cliBlocks.EXIT_CODES_EN)]);
syncMarkedBlocks('docs/zh/guide/ai-agents.md', [autoPair('EXIT_CODES_ZH', cliBlocks.EXIT_CODES_ZH)]);
syncMarkedBlocks('docs/guide/link-modes.md', [autoPair('LINK_MODES_EN', cliBlocks.LINK_MODES_EN)]);
syncMarkedBlocks('docs/zh/guide/link-modes.md', [autoPair('LINK_MODES_ZH', cliBlocks.LINK_MODES_ZH)]);
syncMarkedBlocks('skills/ais/SKILL.md', [autoPair('EXIT_CODES_EN', cliBlocks.EXIT_CODES_EN)]);

// 5) Sync Configuration Reference blocks
syncMarkedBlocks('docs/reference/configuration.md', [autoPair('CONFIG_REFERENCE_EN', configEn)]);
syncMarkedBlocks('docs/zh/reference/configuration.md', [autoPair('CONFIG_REFERENCE_ZH', configZh)]);

// 6) Sync Plugin Public API & Lifecycle Hooks blocks
syncMarkedBlocks('docs/guide/plugins.md', [
  autoPair('PLUGIN_API_EN', pluginBlocks.PLUGIN_API_EN),
  autoPair('PLUGIN_HOOKS_EN', pluginBlocks.PLUGIN_HOOKS_EN),
]);
syncMarkedBlocks('docs/zh/guide/plugins.md', [
  autoPair('PLUGIN_API_ZH', pluginBlocks.PLUGIN_API_ZH),
  autoPair('PLUGIN_HOOKS_ZH', pluginBlocks.PLUGIN_HOOKS_ZH),
]);

if (checkMode) {
  if (drifted.length > 0) {
    console.error('[DRIFT DETECTED] Generated code or docs are out of sync with spec/:');
    for (const d of drifted) console.error('  - ' + d);
    console.error('Run: npm run spec:gen');
    process.exit(1);
  }
  console.log(
    'spec:check PASSED — 3 spec protocols validated, 3 generated TS modules + ' + toolPagesChecked + ' tool pages + all EN/ZH reference docs in sync.'
  );
} else {
  console.log(
    'spec:gen COMPLETE — updated ' + updatedCount + ' file(s) from spec/ (' + toolsSpec.tools.length + ' tools / ' + flatEntries.length + ' adapters, ' + toolPagesChecked + ' tool pages).'
  );
}
