import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const xumAgentsAdapter = createBaseAdapter({
  name: 'xum-agents',
  tool: 'xum',
  subtype: 'agents',
  configPath: ['xum', 'agents'],
  defaultSourceDir: '.xum/agents',
  targetDir: '.xum/agents',
  userTargetDir: '.xum/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
