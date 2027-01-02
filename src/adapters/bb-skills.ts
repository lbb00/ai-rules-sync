import { createBaseAdapter } from './base.js';

export const bbSkillsAdapter = createBaseAdapter({
  name: 'bb-skills',
  tool: 'bb',
  subtype: 'skills',
  configPath: ['bb', 'skills'],
  defaultSourceDir: '.bb/skills',
  targetDir: '.bb/skills',
  userTargetDir: '.bb/skills',
  mode: 'directory',
});
