import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const gitlabDuoCommandsAdapter = createBaseAdapter({
  name: 'gitlab-duo-commands',
  tool: 'gitlab-duo',
  subtype: 'commands',
  configPath: ['gitlab-duo', 'commands'],
  defaultSourceDir: '.agents/commands',
  targetDir: '.agents/commands',
  userTargetDir: '.gitlab/duo/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
