import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const grokBuildRulesAdapter = createBaseAdapter({
  name: 'grok-build-rules',
  tool: 'grok-build',
  subtype: 'rules',
  configPath: ['grok-build', 'rules'],
  defaultSourceDir: '.grok/rules',
  targetDir: '.grok/rules',
  userTargetDir: '.grok/rules',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Rule'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
