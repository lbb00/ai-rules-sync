import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const cortexCodeAgentsAdapter = createBaseAdapter({
  name: 'cortex-code-agents',
  tool: 'cortex-code',
  subtype: 'agents',
  configPath: ['cortex-code', 'agents'],
  defaultSourceDir: '.cortex/agents',
  targetDir: '.cortex/agents',
  userTargetDir: '.snowflake/cortex/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
