import type { LinkMode } from '../dotany/types.js';
import type { Logger } from '../logger.js';
import type { PluginEntry } from '../project-config/types.js';

export type { Logger, PluginEntry };

export type LifecycleCommand = 'add' | 'remove' | 'install' | 'update' | 'import';

export type LifecycleHookName =
  | 'beforeAdd'
  | 'afterAdd'
  | 'beforeRemove'
  | 'afterRemove'
  | 'beforeInstall'
  | 'afterInstall'
  | 'beforeUpdate'
  | 'afterUpdate'
  | 'beforeImport'
  | 'afterImport';

export const LIFECYCLE_HOOK_NAMES: readonly LifecycleHookName[] = [
  'afterAdd',
  'afterImport',
  'afterInstall',
  'afterRemove',
  'afterUpdate',
  'beforeAdd',
  'beforeImport',
  'beforeInstall',
  'beforeRemove',
  'beforeUpdate',
];

export interface HookContext {
  command: LifecycleCommand;
  phase: 'before' | 'after';
  cwd: string;
  userMode: boolean;
  dryRun: boolean;
  jsonMode: boolean;
  tool?: string;
  subtype?: string;
  targetDir?: string;
  args?: Record<string, unknown>;
  results?: unknown;
  logger: Logger;
}

export type BeforeHookResult = void | {
  cancel?: boolean;
  reason?: string;
};

export interface AisLifecycleHooks {
  beforeAdd?(ctx: HookContext): BeforeHookResult | Promise<BeforeHookResult>;
  afterAdd?(ctx: HookContext): void | Promise<void>;
  beforeRemove?(ctx: HookContext): BeforeHookResult | Promise<BeforeHookResult>;
  afterRemove?(ctx: HookContext): void | Promise<void>;
  beforeInstall?(ctx: HookContext): BeforeHookResult | Promise<BeforeHookResult>;
  afterInstall?(ctx: HookContext): void | Promise<void>;
  beforeUpdate?(ctx: HookContext): BeforeHookResult | Promise<BeforeHookResult>;
  afterUpdate?(ctx: HookContext): void | Promise<void>;
  beforeImport?(ctx: HookContext): BeforeHookResult | Promise<BeforeHookResult>;
  afterImport?(ctx: HookContext): void | Promise<void>;
}

export interface PluginAdapterDefinition {
  /** Tool identifier (lowercase kebab-case, e.g. 'acme-ai') */
  tool: string;
  /** Asset subtype (e.g. 'rules', 'skills', 'commands', 'md') */
  subtype: string;
  /** Project-level target directory relative to project root (e.g. '.acme/rules' or '.') */
  targetDir: string;
  /** Optional user-level target directory relative to HOME (e.g. '.acme/rules') */
  userTargetDir?: string;
  /** Sync mode: 'directory', 'file', or 'hybrid' */
  mode: 'directory' | 'file' | 'hybrid';
  /** Default source directory inside rules repo (defaults to targetDir) */
  defaultSourceDir?: string;
  /** Fixed target file name for single-file adapters (e.g. 'ACME.md') */
  fileName?: string;
  /** Single file extension for file/hybrid adapters (e.g. '.md') */
  fileExtension?: string;
  /** Known file suffixes for file/hybrid adapters (e.g. ['.mdc', '.md']) */
  knownSuffixes?: string[];
  /** Optional configPath override in ai-rules-sync.json (defaults to [tool, subtype]) */
  configPath?: string[];
  /** Optional default link mode */
  linkMode?: LinkMode;
  /** Optional human-readable description */
  description?: string;
  /** Allow overriding an existing built-in adapter (default: false) */
  override?: boolean;
}

export interface PluginSetupContext {
  cwd: string;
  options: Record<string, unknown>;
  logger: Logger;
  registerAdapter: (definition: PluginAdapterDefinition) => void;
}

export interface AisPlugin {
  name: string;
  version?: string;
  adapters?: PluginAdapterDefinition[];
  hooks?: Partial<AisLifecycleHooks>;
  setup?(ctx: PluginSetupContext): void | Promise<void>;
}

export type PluginFactory = (
  options: Record<string, unknown>
) => AisPlugin | Promise<AisPlugin>;

export type PluginSourceKind = 'user' | 'local' | 'project';

export type PluginStatusKind = 'loaded' | 'disabled' | 'skipped-untrusted' | 'error';

export interface PluginStatusRecord {
  specifier: string;
  resolvedPath?: string;
  source: PluginSourceKind;
  sourceFile: string;
  status: PluginStatusKind;
  name?: string;
  version?: string;
  reason?: string;
  adapters: string[];
  hooks: string[];
}

export interface TrustedPluginEntry {
  specifier: string;
  projectPath?: string;
  trustedAt: string;
}

export interface TrustedPluginsStore {
  version: 1;
  trusted: TrustedPluginEntry[];
}
