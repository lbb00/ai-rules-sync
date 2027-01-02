import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const devinAgentsAdapter = createBaseAdapter({
  name: 'devin-agents',
  tool: 'devin',
  subtype: 'agents',
  configPath: ['devin', 'agents'],
  defaultSourceDir: '.devin/agents',
  targetDir: '.devin/agents',
  userTargetDir: '.config/devin/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
