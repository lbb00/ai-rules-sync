import { createBaseAdapter } from './base.js';

export const poolSkillsAdapter = createBaseAdapter({
  name: 'pool-skills',
  tool: 'pool',
  subtype: 'skills',
  configPath: ['pool', 'skills'],
  defaultSourceDir: '.poolside/skills',
  targetDir: '.poolside/skills',
  userTargetDir: '.config/poolside/skills',
  mode: 'directory',
});
