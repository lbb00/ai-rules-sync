import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const xumMdAdapter = createBaseAdapter({
  name: 'xum-md',
  tool: 'xum',
  subtype: 'md',
  configPath: ['xum', 'md'],
  defaultSourceDir: '.xum',
  targetDir: '.xum',
  userTargetDir: '.xum',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
