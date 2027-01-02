import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const mimocodeCommandsAdapter = createBaseAdapter({
  name: 'mimocode-commands',
  tool: 'mimocode',
  subtype: 'commands',
  configPath: ['mimocode', 'commands'],
  defaultSourceDir: '.mimocode/commands',
  targetDir: '.mimocode/commands',
  userTargetDir: '.config/mimocode/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
