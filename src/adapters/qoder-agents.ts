import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const qoderAgentsAdapter = createBaseAdapter({
  name: 'qoder-agents',
  tool: 'qoder',
  subtype: 'agents',
  configPath: ['qoder', 'agents'],
  defaultSourceDir: '.qoder/agents',
  targetDir: '.qoder/agents',
  userTargetDir: '.qoder/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
