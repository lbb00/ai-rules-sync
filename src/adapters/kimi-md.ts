import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const kimiMdAdapter = createBaseAdapter({
  name: 'kimi-md',
  tool: 'kimi',
  subtype: 'md',
  configPath: ['kimi', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.kimi',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
