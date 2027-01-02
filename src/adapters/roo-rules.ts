import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const rooRulesAdapter = createBaseAdapter({
  name: 'roo-rules',
  tool: 'roo',
  subtype: 'rules',
  configPath: ['roo', 'rules'],
  defaultSourceDir: '.roo/rules',
  targetDir: '.roo/rules',
  userTargetDir: '.roo/rules',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Rule'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
