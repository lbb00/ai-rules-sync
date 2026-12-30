import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const ampMdAdapter = createBaseAdapter({
  name: 'amp-md',
  tool: 'amp',
  subtype: 'md',
  configPath: ['amp', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.config/amp',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
