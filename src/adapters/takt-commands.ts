import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const taktCommandsAdapter = createBaseAdapter({
  name: 'takt-commands',
  tool: 'takt',
  subtype: 'commands',
  configPath: ['takt', 'commands'],
  defaultSourceDir: '.takt/facets/instructions',
  targetDir: '.takt/facets/instructions',
  userTargetDir: '.takt/facets/instructions',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Instruction'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
