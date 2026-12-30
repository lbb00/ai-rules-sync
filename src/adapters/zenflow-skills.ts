import { createBaseAdapter } from './base.js';

export const zenflowSkillsAdapter = createBaseAdapter({
  name: 'zenflow-skills',
  tool: 'zenflow',
  subtype: 'skills',
  configPath: ['zenflow', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.agents/skills',
  mode: 'directory',
});
