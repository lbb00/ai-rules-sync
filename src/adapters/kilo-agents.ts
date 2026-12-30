import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const kiloAgentsAdapter = createBaseAdapter({
  name: 'kilo-agents',
  tool: 'kilo',
  subtype: 'agents',
  configPath: ['kilo', 'agents'],
  defaultSourceDir: '.kilo/agents',
  targetDir: '.kilo/agents',
  userTargetDir: '.config/kilo/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
