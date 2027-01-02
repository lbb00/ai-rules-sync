import { createBaseAdapter } from './base.js';

export const devinSkillsAdapter = createBaseAdapter({
  name: 'devin-skills',
  tool: 'devin',
  subtype: 'skills',
  configPath: ['devin', 'skills'],
  defaultSourceDir: '.devin/skills',
  targetDir: '.devin/skills',
  userTargetDir: '.config/devin/skills',
  mode: 'directory',
});
