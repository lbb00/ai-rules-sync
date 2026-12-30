import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const theiaCommandsAdapter = createBaseAdapter({
  name: 'theia-commands',
  tool: 'theia',
  subtype: 'commands',
  configPath: ['theia', 'commands'],
  defaultSourceDir: '.prompts',
  targetDir: '.prompts',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Prompt'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
