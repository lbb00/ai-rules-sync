import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const tabnineCommandsAdapter = createBaseAdapter({
  name: 'tabnine-commands',
  tool: 'tabnine',
  subtype: 'commands',
  configPath: ['tabnine', 'commands'],
  defaultSourceDir: '.tabnine/agent/commands',
  targetDir: '.tabnine/agent/commands',
  userTargetDir: '.tabnine/agent/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
