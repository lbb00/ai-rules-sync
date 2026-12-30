import { createBaseAdapter } from './base.js';

export const rovoSkillsAdapter = createBaseAdapter({
  name: 'rovo-skills',
  tool: 'rovo',
  subtype: 'skills',
  configPath: ['rovo', 'skills'],
  defaultSourceDir: '.rovodev/skills',
  targetDir: '.rovodev/skills',
  userTargetDir: '.rovo/skills',
  mode: 'directory',
});
