import { SyncAdapter } from './types.js';
import { createBaseAdapter, createSingleSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

const SUFFIX = '.md';

/**
 * Adapter for OpenCode instruction file (AGENTS.md).
 * Project: ./AGENTS.md
 * User (global): ~/.config/opencode/AGENTS.md
 */
export const opencodeMdAdapter: SyncAdapter = createBaseAdapter({
  name: 'opencode-md',
  tool: 'opencode',
  subtype: 'md',
  configPath: ['opencode', 'md'],
  defaultSourceDir: '.opencode',
  targetDir: '.',
  userTargetDir: '.config/opencode',
  mode: 'file',
  fileSuffixes: [SUFFIX],
  resolveSource: createSingleSuffixResolver(SUFFIX, 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver([SUFFIX]),
});
