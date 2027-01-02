import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const reasonixMdAdapter = createBaseAdapter({
  name: 'reasonix-md',
  tool: 'reasonix',
  subtype: 'md',
  configPath: ['reasonix', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.reasonix',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'REASONIX.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
