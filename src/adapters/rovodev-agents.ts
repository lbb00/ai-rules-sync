import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const rovodevAgentsAdapter = createBaseAdapter({
  name: 'rovodev-agents',
  tool: 'rovodev',
  subtype: 'agents',
  configPath: ['rovodev', 'agents'],
  defaultSourceDir: '.rovodev/agents',
  targetDir: '.rovodev/agents',
  userTargetDir: '.rovodev/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
