import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const codewhaleMdAdapter = createBaseAdapter({
  name: 'codewhale-md',
  tool: 'codewhale',
  subtype: 'md',
  configPath: ['codewhale', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.codewhale',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
