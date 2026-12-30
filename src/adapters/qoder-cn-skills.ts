import { createBaseAdapter } from './base.js';

export const qoderCnSkillsAdapter = createBaseAdapter({
  name: 'qoder-cn-skills',
  tool: 'qoder-cn',
  subtype: 'skills',
  configPath: ['qoder-cn', 'skills'],
  defaultSourceDir: '.qoder/skills',
  targetDir: '.qoder/skills',
  userTargetDir: '.qoder-cn/skills',
  mode: 'directory',
});
