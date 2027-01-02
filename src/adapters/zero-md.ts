import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const zeroMdAdapter = createBaseAdapter({
  name: 'zero-md',
  tool: 'zero',
  subtype: 'md',
  configPath: ['zero', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.config/zero',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'ZERO.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
