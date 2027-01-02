import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const cortexCodeMdAdapter = createBaseAdapter({
  name: 'cortex-code-md',
  tool: 'cortex-code',
  subtype: 'md',
  configPath: ['cortex-code', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
