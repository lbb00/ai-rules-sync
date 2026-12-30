import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const zedMdAdapter = createBaseAdapter({
  name: 'zed-md',
  tool: 'zed',
  subtype: 'md',
  configPath: ['zed', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.config/zed',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
