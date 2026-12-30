import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const zcodeCommandsAdapter = createBaseAdapter({
  name: 'zcode-commands',
  tool: 'zcode',
  subtype: 'commands',
  configPath: ['zcode', 'commands'],
  defaultSourceDir: '.zcode/commands',
  targetDir: '.zcode/commands',
  userTargetDir: '.zcode/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
