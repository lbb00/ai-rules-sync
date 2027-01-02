import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const grokBuildCommandsAdapter = createBaseAdapter({
  name: 'grok-build-commands',
  tool: 'grok-build',
  subtype: 'commands',
  configPath: ['grok-build', 'commands'],
  defaultSourceDir: '.grok/commands',
  targetDir: '.grok/commands',
  userTargetDir: '.grok/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
