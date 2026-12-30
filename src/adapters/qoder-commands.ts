import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const qoderCommandsAdapter = createBaseAdapter({
  name: 'qoder-commands',
  tool: 'qoder',
  subtype: 'commands',
  configPath: ['qoder', 'commands'],
  defaultSourceDir: '.qoder/commands',
  targetDir: '.qoder/commands',
  userTargetDir: '.qoder/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
