import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const devinMdAdapter = createBaseAdapter({
  name: 'devin-md',
  tool: 'devin',
  subtype: 'md',
  configPath: ['devin', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
