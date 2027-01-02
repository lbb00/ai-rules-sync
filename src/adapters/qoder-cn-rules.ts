import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const qoderCnRulesAdapter = createBaseAdapter({
  name: 'qoder-cn-rules',
  tool: 'qoder-cn',
  subtype: 'rules',
  configPath: ['qoder-cn', 'rules'],
  defaultSourceDir: '.qoder/rules',
  targetDir: '.qoder/rules',
  userTargetDir: '.qoder-cn/rules',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Rule'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
