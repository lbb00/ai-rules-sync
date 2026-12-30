import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const hermesMdAdapter = createBaseAdapter({
  name: 'hermes-md',
  tool: 'hermes',
  subtype: 'md',
  configPath: ['hermes', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], '.hermes.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
