import { createBaseAdapter } from './base.js';

export const bobSkillsAdapter = createBaseAdapter({
  name: 'bob-skills',
  tool: 'bob',
  subtype: 'skills',
  configPath: ['bob', 'skills'],
  defaultSourceDir: '.bob/skills',
  targetDir: '.bob/skills',
  userTargetDir: '.bob/skills',
  mode: 'directory',
});
