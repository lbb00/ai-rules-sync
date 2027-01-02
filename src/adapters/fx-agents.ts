import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const fxAgentsAdapter = createBaseAdapter({
  name: 'fx-agents',
  tool: 'fx',
  subtype: 'agents',
  configPath: ['fx', 'agents'],
  defaultSourceDir: '.fx/agents',
  targetDir: '.fx/agents',
  userTargetDir: '.fx/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
