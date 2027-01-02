import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const grokBuildMdAdapter = createBaseAdapter({
  name: 'grok-build-md',
  tool: 'grok-build',
  subtype: 'md',
  configPath: ['grok-build', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.grok',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
