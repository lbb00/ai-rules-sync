import { createBaseAdapter } from './base.js';

export const kimiSkillsAdapter = createBaseAdapter({
  name: 'kimi-skills',
  tool: 'kimi',
  subtype: 'skills',
  configPath: ['kimi', 'skills'],
  defaultSourceDir: '.kimi/skills',
  targetDir: '.kimi/skills',
  userTargetDir: '.kimi/skills',
  mode: 'directory',
});
