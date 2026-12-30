import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const codexPromptsAdapter = createBaseAdapter({
  name: 'codex-prompts',
  tool: 'codex',
  subtype: 'prompts',
  configPath: ['codex', 'prompts'],
  defaultSourceDir: '.codex/prompts',
  targetDir: '.codex/prompts',
  userTargetDir: '.codex/prompts',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Prompt'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
