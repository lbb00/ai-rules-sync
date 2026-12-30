import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const rovoMdAdapter = createBaseAdapter({
  name: 'rovo-md',
  tool: 'rovo',
  subtype: 'md',
  configPath: ['rovo', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.rovo',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
