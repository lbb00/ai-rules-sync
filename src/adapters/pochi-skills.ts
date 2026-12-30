import { createBaseAdapter } from './base.js';

export const pochiSkillsAdapter = createBaseAdapter({
  name: 'pochi-skills',
  tool: 'pochi',
  subtype: 'skills',
  configPath: ['pochi', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.agents/skills',
  mode: 'directory',
});
