import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const theiaAgentsAdapter = createBaseAdapter({
  name: 'theia-agents',
  tool: 'theia',
  subtype: 'agents',
  configPath: ['theia', 'agents'],
  defaultSourceDir: '.agents/agents',
  targetDir: '.agents/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
