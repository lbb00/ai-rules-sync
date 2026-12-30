import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const mimocodeAgentsAdapter = createBaseAdapter({
  name: 'mimocode-agents',
  tool: 'mimocode',
  subtype: 'agents',
  configPath: ['mimocode', 'agents'],
  defaultSourceDir: '.mimocode/agents',
  targetDir: '.mimocode/agents',
  userTargetDir: '.config/mimocode/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
