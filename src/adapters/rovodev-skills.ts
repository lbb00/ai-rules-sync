import { createBaseAdapter } from './base.js';

export const rovodevSkillsAdapter = createBaseAdapter({
  name: 'rovodev-skills',
  tool: 'rovodev',
  subtype: 'skills',
  configPath: ['rovodev', 'skills'],
  defaultSourceDir: '.rovodev/skills',
  targetDir: '.rovodev/skills',
  userTargetDir: '.rovodev/skills',
  mode: 'directory',
});
