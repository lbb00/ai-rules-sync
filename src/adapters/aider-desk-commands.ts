import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const aiderDeskCommandsAdapter = createBaseAdapter({
  name: 'aider-desk-commands',
  tool: 'aider-desk',
  subtype: 'commands',
  configPath: ['aider-desk', 'commands'],
  defaultSourceDir: '.aider-desk/commands',
  targetDir: '.aider-desk/commands',
  userTargetDir: '.aider-desk/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
