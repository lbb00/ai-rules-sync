import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const codebuddyWorkflowsAdapter = createBaseAdapter({
  name: 'codebuddy-workflows',
  tool: 'codebuddy',
  subtype: 'workflows',
  configPath: ['codebuddy', 'workflows'],
  defaultSourceDir: '.codebuddy/workflows',
  targetDir: '.codebuddy/workflows',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Workflow'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
