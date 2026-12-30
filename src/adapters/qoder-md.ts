import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const qoderMdAdapter = createBaseAdapter({
  name: 'qoder-md',
  tool: 'qoder',
  subtype: 'md',
  configPath: ['qoder', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.qoder',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
