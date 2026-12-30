import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const bobRulesAdapter = createBaseAdapter({
  name: 'bob-rules',
  tool: 'bob',
  subtype: 'rules',
  configPath: ['bob', 'rules'],
  defaultSourceDir: '.bob/rules',
  targetDir: '.bob/rules',
  userTargetDir: '.bob/rules',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Rule'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
