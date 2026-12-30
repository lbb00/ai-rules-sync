import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const bobCommandsAdapter = createBaseAdapter({
  name: 'bob-commands',
  tool: 'bob',
  subtype: 'commands',
  configPath: ['bob', 'commands'],
  defaultSourceDir: '.bob/commands',
  targetDir: '.bob/commands',
  userTargetDir: '.bob/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
