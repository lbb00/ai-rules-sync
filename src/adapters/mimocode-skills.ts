import { createBaseAdapter } from './base.js';

export const mimocodeSkillsAdapter = createBaseAdapter({
  name: 'mimocode-skills',
  tool: 'mimocode',
  subtype: 'skills',
  configPath: ['mimocode', 'skills'],
  defaultSourceDir: '.mimocode/skills',
  targetDir: '.mimocode/skills',
  userTargetDir: '.config/mimocode/skills',
  mode: 'directory',
});
