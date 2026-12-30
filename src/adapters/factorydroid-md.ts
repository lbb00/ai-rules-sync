import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const factorydroidMdAdapter = createBaseAdapter({
  name: 'factorydroid-md',
  tool: 'factorydroid',
  subtype: 'md',
  configPath: ['factorydroid', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.factory',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
