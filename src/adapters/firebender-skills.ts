import { createBaseAdapter } from './base.js';

export const firebenderSkillsAdapter = createBaseAdapter({
  name: 'firebender-skills',
  tool: 'firebender',
  subtype: 'skills',
  configPath: ['firebender', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.agents/skills',
  mode: 'directory',
});
