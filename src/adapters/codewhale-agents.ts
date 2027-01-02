import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const codewhaleAgentsAdapter = createBaseAdapter({
  name: 'codewhale-agents',
  tool: 'codewhale',
  subtype: 'agents',
  configPath: ['codewhale', 'agents'],
  defaultSourceDir: '.codewhale/agents',
  targetDir: '.codewhale/agents',
  userTargetDir: '.codewhale/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
