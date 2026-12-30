import { createBaseAdapter } from './base.js';

export const openbitfunSkillsAdapter = createBaseAdapter({
  name: 'openbitfun-skills',
  tool: 'openbitfun',
  subtype: 'skills',
  configPath: ['openbitfun', 'skills'],
  defaultSourceDir: '.openbitfun/skills',
  targetDir: '.openbitfun/skills',
  userTargetDir: '.openbitfun/skills',
  mode: 'directory',
});
