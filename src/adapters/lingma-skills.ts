import { createBaseAdapter } from './base.js';

export const lingmaSkillsAdapter = createBaseAdapter({
  name: 'lingma-skills',
  tool: 'lingma',
  subtype: 'skills',
  configPath: ['lingma', 'skills'],
  defaultSourceDir: '.lingma/skills',
  targetDir: '.lingma/skills',
  userTargetDir: '.lingma/skills',
  mode: 'directory',
});
