import { createBaseAdapter } from './base.js';

export const gitlabDuoSkillsAdapter = createBaseAdapter({
  name: 'gitlab-duo-skills',
  tool: 'gitlab-duo',
  subtype: 'skills',
  configPath: ['gitlab-duo', 'skills'],
  defaultSourceDir: '.gitlab/duo/skills',
  targetDir: '.gitlab/duo/skills',
  userTargetDir: '.gitlab/duo/skills',
  mode: 'directory',
});
