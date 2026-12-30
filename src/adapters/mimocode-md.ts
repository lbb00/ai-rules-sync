import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const mimocodeMdAdapter = createBaseAdapter({
  name: 'mimocode-md',
  tool: 'mimocode',
  subtype: 'md',
  configPath: ['mimocode', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.config/mimocode',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
