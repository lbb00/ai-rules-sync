import { createBaseAdapter } from './base.js';

export const reasonixSkillsAdapter = createBaseAdapter({
  name: 'reasonix-skills',
  tool: 'reasonix',
  subtype: 'skills',
  configPath: ['reasonix', 'skills'],
  defaultSourceDir: '.reasonix/skills',
  targetDir: '.reasonix/skills',
  userTargetDir: '.reasonix/skills',
  mode: 'directory',
});
