import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const commandCodeAgentsAdapter = createBaseAdapter({
  name: 'command-code-agents',
  tool: 'command-code',
  subtype: 'agents',
  configPath: ['command-code', 'agents'],
  defaultSourceDir: '.commandcode/agents',
  targetDir: '.commandcode/agents',
  userTargetDir: '.commandcode/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
