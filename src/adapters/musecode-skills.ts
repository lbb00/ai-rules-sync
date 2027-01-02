import { createBaseAdapter } from './base.js';

export const musecodeSkillsAdapter = createBaseAdapter({
  name: 'musecode-skills',
  tool: 'musecode',
  subtype: 'skills',
  configPath: ['musecode', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.config/muse/skills',
  mode: 'directory',
});
