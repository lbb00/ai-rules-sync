import { createBaseAdapter } from './base.js';

export const aiderDeskSkillsAdapter = createBaseAdapter({
  name: 'aider-desk-skills',
  tool: 'aider-desk',
  subtype: 'skills',
  configPath: ['aider-desk', 'skills'],
  defaultSourceDir: '.aider-desk/skills',
  targetDir: '.aider-desk/skills',
  userTargetDir: '.aider-desk/skills',
  mode: 'directory',
});
