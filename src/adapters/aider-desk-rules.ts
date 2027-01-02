import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const aiderDeskRulesAdapter = createBaseAdapter({
  name: 'aider-desk-rules',
  tool: 'aider-desk',
  subtype: 'rules',
  configPath: ['aider-desk', 'rules'],
  defaultSourceDir: '.aider-desk/rules',
  targetDir: '.aider-desk/rules',
  userTargetDir: '.aider-desk/rules',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Rule'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
