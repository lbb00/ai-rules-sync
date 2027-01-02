import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const rovodevCommandsAdapter = createBaseAdapter({
  name: 'rovodev-commands',
  tool: 'rovodev',
  subtype: 'commands',
  configPath: ['rovodev', 'commands'],
  defaultSourceDir: '.rovodev/commands',
  targetDir: '.rovodev/commands',
  userTargetDir: '.rovodev/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
