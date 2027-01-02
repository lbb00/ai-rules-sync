import { createBaseAdapter } from './base.js';

export const fxSkillsAdapter = createBaseAdapter({
  name: 'fx-skills',
  tool: 'fx',
  subtype: 'skills',
  configPath: ['fx', 'skills'],
  defaultSourceDir: '.fx/skills',
  targetDir: '.fx/skills',
  userTargetDir: '.fx/skills',
  mode: 'directory',
});
