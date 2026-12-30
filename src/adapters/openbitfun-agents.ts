import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const openbitfunAgentsAdapter = createBaseAdapter({
  name: 'openbitfun-agents',
  tool: 'openbitfun',
  subtype: 'agents',
  configPath: ['openbitfun', 'agents'],
  defaultSourceDir: '.openbitfun/agents',
  targetDir: '.openbitfun/agents',
  userTargetDir: '.openbitfun/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
