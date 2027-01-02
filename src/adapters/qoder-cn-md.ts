import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const qoderCnMdAdapter = createBaseAdapter({
  name: 'qoder-cn-md',
  tool: 'qoder-cn',
  subtype: 'md',
  configPath: ['qoder-cn', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.qoder-cn',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
