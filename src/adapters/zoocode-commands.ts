import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const zoocodeCommandsAdapter = createBaseAdapter({
  name: 'zoocode-commands',
  tool: 'zoocode',
  subtype: 'commands',
  configPath: ['zoocode', 'commands'],
  defaultSourceDir: '.roo/commands',
  targetDir: '.roo/commands',
  userTargetDir: '.roo/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
