import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const openhandsAgentsAdapter = createBaseAdapter({
  name: 'openhands-agents',
  tool: 'openhands',
  subtype: 'agents',
  configPath: ['openhands', 'agents'],
  defaultSourceDir: '.openhands/agents',
  targetDir: '.openhands/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
