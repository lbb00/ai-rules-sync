import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const qoderCnCommandsAdapter = createBaseAdapter({
  name: 'qoder-cn-commands',
  tool: 'qoder-cn',
  subtype: 'commands',
  configPath: ['qoder-cn', 'commands'],
  defaultSourceDir: '.qoder/commands',
  targetDir: '.qoder/commands',
  userTargetDir: '.qoder-cn/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
