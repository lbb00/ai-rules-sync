import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const musecodeMdAdapter = createBaseAdapter({
  name: 'musecode-md',
  tool: 'musecode',
  subtype: 'md',
  configPath: ['musecode', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
