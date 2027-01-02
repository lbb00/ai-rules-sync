import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const mistralVibePromptsAdapter = createBaseAdapter({
  name: 'mistral-vibe-prompts',
  tool: 'mistral-vibe',
  subtype: 'prompts',
  configPath: ['mistral-vibe', 'prompts'],
  defaultSourceDir: '.vibe/prompts',
  targetDir: '.vibe/prompts',
  userTargetDir: '.vibe/prompts',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Prompt'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
