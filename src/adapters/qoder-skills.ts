import { createBaseAdapter } from './base.js';

export const qoderSkillsAdapter = createBaseAdapter({
  name: 'qoder-skills',
  tool: 'qoder',
  subtype: 'skills',
  configPath: ['qoder', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.agents/skills',
  mode: 'directory',
});
