import { createBaseAdapter } from './base.js';

export const onaSkillsAdapter = createBaseAdapter({
  name: 'ona-skills',
  tool: 'ona',
  subtype: 'skills',
  configPath: ['ona', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.ona/skills',
  mode: 'directory',
});
