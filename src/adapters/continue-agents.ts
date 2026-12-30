import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const continueAgentsAdapter = createBaseAdapter({
  name: 'continue-agents',
  tool: 'continue',
  subtype: 'agents',
  configPath: ['continue', 'agents'],
  defaultSourceDir: '.continue/agents',
  targetDir: '.continue/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
