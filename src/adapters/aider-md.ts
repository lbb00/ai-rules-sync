import { SyncAdapter } from './types.js';
import { createBaseAdapter, createSingleSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

const SUFFIX = '.md';

/**
 * Adapter for Aider conventions file (CONVENTIONS.md at project root)
 */
export const aiderMdAdapter: SyncAdapter = createBaseAdapter({
  name: 'aider-md',
  tool: 'aider',
  subtype: 'md',
  configPath: ['aider', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  mode: 'file',
  fileSuffixes: [SUFFIX],
  resolveSource: createSingleSuffixResolver(SUFFIX, 'CONVENTIONS.md'),
  resolveTargetName: createSuffixAwareTargetResolver([SUFFIX]),
});
