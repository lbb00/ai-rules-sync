import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const claudeWorkflowsAdapter = createBaseAdapter({
  name: 'claude-workflows',
  tool: 'claude',
  subtype: 'workflows',
  configPath: ['claude', 'workflows'],
  defaultSourceDir: '.claude/workflows',
  targetDir: '.claude/workflows',
  userTargetDir: '.claude/workflows',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Workflow'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
