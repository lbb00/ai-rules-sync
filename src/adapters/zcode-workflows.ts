import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const zcodeWorkflowsAdapter = createBaseAdapter({
  name: 'zcode-workflows',
  tool: 'zcode',
  subtype: 'workflows',
  configPath: ['zcode', 'workflows'],
  defaultSourceDir: '.zcode/workflows',
  targetDir: '.zcode/workflows',
  userTargetDir: '.zcode/workflows',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Workflow'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
