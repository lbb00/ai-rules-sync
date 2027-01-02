import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const mistralVibeAgentsAdapter = createBaseAdapter({
  name: 'mistral-vibe-agents',
  tool: 'mistral-vibe',
  subtype: 'agents',
  configPath: ['mistral-vibe', 'agents'],
  defaultSourceDir: '.vibe/agents',
  targetDir: '.vibe/agents',
  userTargetDir: '.vibe/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
