import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const zcodeMdAdapter = createBaseAdapter({
  name: 'zcode-md',
  tool: 'zcode',
  subtype: 'md',
  configPath: ['zcode', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.zcode',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
