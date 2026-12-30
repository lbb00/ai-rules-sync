import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const zoocodeRulesAdapter = createBaseAdapter({
  name: 'zoocode-rules',
  tool: 'zoocode',
  subtype: 'rules',
  configPath: ['zoocode', 'rules'],
  defaultSourceDir: '.roo/rules',
  targetDir: '.roo/rules',
  userTargetDir: '.roo/rules',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Rule'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
