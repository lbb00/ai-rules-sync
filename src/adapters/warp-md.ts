import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const warpMdAdapter = createBaseAdapter({
  name: 'warp-md',
  tool: 'warp',
  subtype: 'md',
  configPath: ['warp', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'WARP.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
