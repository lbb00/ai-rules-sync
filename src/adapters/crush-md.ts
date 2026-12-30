import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const crushMdAdapter = createBaseAdapter({
  name: 'crush-md',
  tool: 'crush',
  subtype: 'md',
  configPath: ['crush', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.config/crush',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'CRUSH.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
