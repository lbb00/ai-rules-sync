import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const codebuddyAgentsAdapter = createBaseAdapter({
  name: 'codebuddy-agents',
  tool: 'codebuddy',
  subtype: 'agents',
  configPath: ['codebuddy', 'agents'],
  defaultSourceDir: '.codebuddy/agents',
  targetDir: '.codebuddy/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
