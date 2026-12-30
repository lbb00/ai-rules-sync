import { createBaseAdapter } from './base.js';

export const crushSkillsAdapter = createBaseAdapter({
  name: 'crush-skills',
  tool: 'crush',
  subtype: 'skills',
  configPath: ['crush', 'skills'],
  defaultSourceDir: '.crush/skills',
  targetDir: '.crush/skills',
  userTargetDir: '.config/crush/skills',
  mode: 'directory',
});
