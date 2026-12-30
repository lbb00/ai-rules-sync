import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const rovoAgentsAdapter = createBaseAdapter({
  name: 'rovo-agents',
  tool: 'rovo',
  subtype: 'agents',
  configPath: ['rovo', 'agents'],
  defaultSourceDir: '.rovodev/agents',
  targetDir: '.rovodev/agents',
  userTargetDir: '.rovo/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
