import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const aiderDeskAgentsAdapter = createBaseAdapter({
  name: 'aider-desk-agents',
  tool: 'aider-desk',
  subtype: 'agents',
  configPath: ['aider-desk', 'agents'],
  defaultSourceDir: '.aider-desk/agents',
  targetDir: '.aider-desk/agents',
  userTargetDir: '.aider-desk/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
