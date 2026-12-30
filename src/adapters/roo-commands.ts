import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const rooCommandsAdapter = createBaseAdapter({
  name: 'roo-commands',
  tool: 'roo',
  subtype: 'commands',
  configPath: ['roo', 'commands'],
  defaultSourceDir: '.roo/commands',
  targetDir: '.roo/commands',
  userTargetDir: '.roo/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
