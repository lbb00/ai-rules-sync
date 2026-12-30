import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const qoderCnAgentsAdapter = createBaseAdapter({
  name: 'qoder-cn-agents',
  tool: 'qoder-cn',
  subtype: 'agents',
  configPath: ['qoder-cn', 'agents'],
  defaultSourceDir: '.qoder/agents',
  targetDir: '.qoder/agents',
  userTargetDir: '.qoder-cn/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
