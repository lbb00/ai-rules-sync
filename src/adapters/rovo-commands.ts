import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const rovoCommandsAdapter = createBaseAdapter({
  name: 'rovo-commands',
  tool: 'rovo',
  subtype: 'commands',
  configPath: ['rovo', 'commands'],
  defaultSourceDir: '.rovodev/commands',
  targetDir: '.rovodev/commands',
  userTargetDir: '.rovo/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
