import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const kiroPromptsAdapter = createBaseAdapter({
  name: 'kiro-prompts',
  tool: 'kiro',
  subtype: 'prompts',
  configPath: ['kiro', 'prompts'],
  defaultSourceDir: '.kiro/prompts',
  targetDir: '.kiro/prompts',
  userTargetDir: '.kiro/prompts',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Prompt'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
