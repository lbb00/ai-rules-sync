import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const qwenWorkflowsAdapter = createBaseAdapter({
  name: 'qwen-workflows',
  tool: 'qwen',
  subtype: 'workflows',
  configPath: ['qwen', 'workflows'],
  defaultSourceDir: '.qwen/workflows',
  targetDir: '.qwen/workflows',
  userTargetDir: '.qwen/workflows',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Workflow'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
