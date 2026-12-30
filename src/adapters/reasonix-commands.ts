import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const reasonixCommandsAdapter = createBaseAdapter({
  name: 'reasonix-commands',
  tool: 'reasonix',
  subtype: 'commands',
  configPath: ['reasonix', 'commands'],
  defaultSourceDir: '.reasonix/commands',
  targetDir: '.reasonix/commands',
  userTargetDir: '.reasonix/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
