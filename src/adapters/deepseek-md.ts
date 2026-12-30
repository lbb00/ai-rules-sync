import { SyncAdapter } from './types.js';
import { createBaseAdapter, createSingleSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

const SUFFIX = '.md';

/**
 * Adapter for DeepSeek Harness (dsh) instruction files (AGENTS.md / CLAUDE.md).
 * Project: ./AGENTS.md
 * User (global): ~/.dsh/AGENTS.md
 */
export const deepseekMdAdapter: SyncAdapter = createBaseAdapter({
  name: 'deepseek-md',
  tool: 'deepseek',
  subtype: 'md',
  configPath: ['deepseek', 'md'],
  defaultSourceDir: '.dsh',
  targetDir: '.',
  userTargetDir: '.dsh',
  mode: 'file',
  fileSuffixes: [SUFFIX],
  resolveSource: createSingleSuffixResolver(SUFFIX, 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver([SUFFIX]),
});
