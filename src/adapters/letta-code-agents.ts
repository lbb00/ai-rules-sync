import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const lettaCodeAgentsAdapter = createBaseAdapter({
  name: 'letta-code-agents',
  tool: 'letta-code',
  subtype: 'agents',
  configPath: ['letta-code', 'agents'],
  defaultSourceDir: '.letta/agents',
  targetDir: '.letta/agents',
  userTargetDir: '.letta/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
