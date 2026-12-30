import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const gooseAgentsAdapter = createBaseAdapter({
  name: 'goose-agents',
  tool: 'goose',
  subtype: 'agents',
  configPath: ['goose', 'agents'],
  defaultSourceDir: '.goose/agents',
  targetDir: '.goose/agents',
  userTargetDir: '.config/goose/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
