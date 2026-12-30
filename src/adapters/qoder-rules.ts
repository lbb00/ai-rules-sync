import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const qoderRulesAdapter = createBaseAdapter({
  name: 'qoder-rules',
  tool: 'qoder',
  subtype: 'rules',
  configPath: ['qoder', 'rules'],
  defaultSourceDir: '.qoder/rules',
  targetDir: '.qoder/rules',
  userTargetDir: '.qoder/rules',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Rule'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
