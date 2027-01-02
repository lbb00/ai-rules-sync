import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const commandCodeCommandsAdapter = createBaseAdapter({
  name: 'command-code-commands',
  tool: 'command-code',
  subtype: 'commands',
  configPath: ['command-code', 'commands'],
  defaultSourceDir: '.commandcode/commands',
  targetDir: '.commandcode/commands',
  userTargetDir: '.commandcode/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
