import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const zcodeAgentsAdapter = createBaseAdapter({
  name: 'zcode-agents',
  tool: 'zcode',
  subtype: 'agents',
  configPath: ['zcode', 'agents'],
  defaultSourceDir: '.zcode/agents',
  targetDir: '.zcode/agents',
  userTargetDir: '.zcode/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
