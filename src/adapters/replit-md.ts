import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const replitMdAdapter = createBaseAdapter({
  name: 'replit-md',
  tool: 'replit',
  subtype: 'md',
  configPath: ['replit', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'replit.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
