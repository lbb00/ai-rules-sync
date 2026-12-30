import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const deepagentsMdAdapter = createBaseAdapter({
  name: 'deepagents-md',
  tool: 'deepagents',
  subtype: 'md',
  configPath: ['deepagents', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.deepagents/agent',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
