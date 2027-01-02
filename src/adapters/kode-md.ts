import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

/**
 * Adapter for Kode AGENTS.md instructions.
 * Verified against shareAI-lab/Kode README.md
 */
export const kodeMdAdapter = createBaseAdapter({
  name: 'kode-md',
  tool: 'kode',
  subtype: 'md',
  configPath: ['kode', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
