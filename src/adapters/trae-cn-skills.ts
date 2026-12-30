import { createBaseAdapter } from './base.js';

export const traeCnSkillsAdapter = createBaseAdapter({
  name: 'trae-cn-skills',
  tool: 'trae-cn',
  subtype: 'skills',
  configPath: ['trae-cn', 'skills'],
  defaultSourceDir: '.trae/skills',
  targetDir: '.trae/skills',
  userTargetDir: '.trae-cn/skills',
  mode: 'directory',
});
