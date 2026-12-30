import { createBaseAdapter } from './base.js';

export const crushSkillsAdapter = createBaseAdapter({
  name: 'crush-skills',
  tool: 'crush',
  subtype: 'skills',
  configPath: ['crush', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.agents/skills',
  mode: 'directory',
});
