import { createBaseAdapter } from './base.js';

export const replitSkillsAdapter = createBaseAdapter({
  name: 'replit-skills',
  tool: 'replit',
  subtype: 'skills',
  configPath: ['replit', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  mode: 'directory',
});
