import { createBaseAdapter } from './base.js';

export const rooSkillsAdapter = createBaseAdapter({
  name: 'roo-skills',
  tool: 'roo',
  subtype: 'skills',
  configPath: ['roo', 'skills'],
  defaultSourceDir: '.roo/skills',
  targetDir: '.roo/skills',
  userTargetDir: '.roo/skills',
  mode: 'directory',
});
