import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const musecodeAgentsAdapter = createBaseAdapter({
  name: 'musecode-agents',
  tool: 'musecode',
  subtype: 'agents',
  configPath: ['musecode', 'agents'],
  defaultSourceDir: '.agents/agents',
  targetDir: '.agents/agents',
  userTargetDir: '.config/muse/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
