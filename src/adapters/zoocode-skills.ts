import { createBaseAdapter } from './base.js';

export const zoocodeSkillsAdapter = createBaseAdapter({
  name: 'zoocode-skills',
  tool: 'zoocode',
  subtype: 'skills',
  configPath: ['zoocode', 'skills'],
  defaultSourceDir: '.roo/skills',
  targetDir: '.roo/skills',
  userTargetDir: '.roo/skills',
  mode: 'directory',
});
