import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const kiloMdAdapter = createBaseAdapter({
  name: 'kilo-md',
  tool: 'kilo',
  subtype: 'md',
  configPath: ['kilo', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.config/kilo',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
