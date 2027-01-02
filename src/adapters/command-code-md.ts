import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const commandCodeMdAdapter = createBaseAdapter({
  name: 'command-code-md',
  tool: 'command-code',
  subtype: 'md',
  configPath: ['command-code', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.commandcode',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
