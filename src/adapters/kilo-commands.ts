import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const kiloCommandsAdapter = createBaseAdapter({
  name: 'kilo-commands',
  tool: 'kilo',
  subtype: 'commands',
  configPath: ['kilo', 'commands'],
  defaultSourceDir: '.kilo/commands',
  targetDir: '.kilo/commands',
  userTargetDir: '.config/kilo/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
