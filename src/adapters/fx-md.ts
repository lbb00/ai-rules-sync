import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const fxMdAdapter = createBaseAdapter({
  name: 'fx-md',
  tool: 'fx',
  subtype: 'md',
  configPath: ['fx', 'md'],
  defaultSourceDir: '.fx',
  targetDir: '.fx',
  userTargetDir: '.fx',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
