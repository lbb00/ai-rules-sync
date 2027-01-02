import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const tabnineAgentsAdapter = createBaseAdapter({
  name: 'tabnine-agents',
  tool: 'tabnine',
  subtype: 'agents',
  configPath: ['tabnine', 'agents'],
  defaultSourceDir: '.tabnine/agent/agents',
  targetDir: '.tabnine/agent/agents',
  userTargetDir: '.tabnine/agent/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
