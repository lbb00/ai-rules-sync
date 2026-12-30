import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const gitlabDuoRulesAdapter = createBaseAdapter({
  name: 'gitlab-duo-rules',
  tool: 'gitlab-duo',
  subtype: 'rules',
  configPath: ['gitlab-duo', 'rules'],
  defaultSourceDir: '.gitlab/duo',
  targetDir: '.gitlab/duo',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Rule'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
