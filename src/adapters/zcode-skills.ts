import { createBaseAdapter } from './base.js';

export const zcodeSkillsAdapter = createBaseAdapter({
  name: 'zcode-skills',
  tool: 'zcode',
  subtype: 'skills',
  configPath: ['zcode', 'skills'],
  defaultSourceDir: '.zcode/skills',
  targetDir: '.zcode/skills',
  userTargetDir: '.zcode/skills',
  mode: 'directory',
});
