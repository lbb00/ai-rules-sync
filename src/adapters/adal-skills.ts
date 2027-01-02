import { createBaseAdapter } from './base.js';

export const adalSkillsAdapter = createBaseAdapter({
  name: 'adal-skills',
  tool: 'adal',
  subtype: 'skills',
  configPath: ['adal', 'skills'],
  defaultSourceDir: '.adal/skills',
  targetDir: '.adal/skills',
  userTargetDir: '.adal/skills',
  mode: 'directory',
});
