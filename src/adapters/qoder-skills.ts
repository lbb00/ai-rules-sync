import { createBaseAdapter } from './base.js';

export const qoderSkillsAdapter = createBaseAdapter({
  name: 'qoder-skills',
  tool: 'qoder',
  subtype: 'skills',
  configPath: ['qoder', 'skills'],
  defaultSourceDir: '.qoder/skills',
  targetDir: '.qoder/skills',
  userTargetDir: '.qoder/skills',
  mode: 'directory',
});
