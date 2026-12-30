import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const crushCommandsAdapter = createBaseAdapter({
  name: 'crush-commands',
  tool: 'crush',
  subtype: 'commands',
  configPath: ['crush', 'commands'],
  defaultSourceDir: '.crush/commands',
  targetDir: '.crush/commands',
  userTargetDir: '.config/crush/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
