import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const gooseCommandsAdapter = createBaseAdapter({
  name: 'goose-commands',
  tool: 'goose',
  subtype: 'commands',
  configPath: ['goose', 'commands'],
  defaultSourceDir: '.goose/recipes',
  targetDir: '.goose/recipes',
  userTargetDir: '.config/goose/recipes',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Recipe'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
