import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const openclawMdAdapter = createBaseAdapter({
  name: 'openclaw-md',
  tool: 'openclaw',
  subtype: 'md',
  configPath: ['openclaw', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.openclaw/workspace',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
