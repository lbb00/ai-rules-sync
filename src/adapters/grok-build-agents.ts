import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const grokBuildAgentsAdapter = createBaseAdapter({
  name: 'grok-build-agents',
  tool: 'grok-build',
  subtype: 'agents',
  configPath: ['grok-build', 'agents'],
  defaultSourceDir: '.grok/agents',
  targetDir: '.grok/agents',
  userTargetDir: '.grok/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
