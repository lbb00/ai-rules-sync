import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const qwenMdAdapter = createBaseAdapter({
  name: 'qwen-md',
  tool: 'qwen',
  subtype: 'md',
  configPath: ['qwen', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.qwen',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'QWEN.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
