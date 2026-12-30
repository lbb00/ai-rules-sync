import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const bbMdAdapter = createBaseAdapter({
  name: 'bb-md',
  tool: 'bb',
  subtype: 'md',
  configPath: ['bb', 'md'],
  defaultSourceDir: '.bb',
  targetDir: '.bb',
  userTargetDir: '.bb',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
