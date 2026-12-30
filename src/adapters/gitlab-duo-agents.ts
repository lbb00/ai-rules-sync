import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const gitlabDuoAgentsAdapter = createBaseAdapter({
  name: 'gitlab-duo-agents',
  tool: 'gitlab-duo',
  subtype: 'agents',
  configPath: ['gitlab-duo', 'agents'],
  defaultSourceDir: '.agents/agents',
  targetDir: '.agents/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
