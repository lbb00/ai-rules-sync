import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const rovodevMdAdapter = createBaseAdapter({
  name: 'rovodev-md',
  tool: 'rovodev',
  subtype: 'md',
  configPath: ['rovodev', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.rovodev',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
