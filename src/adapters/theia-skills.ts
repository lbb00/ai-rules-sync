import { createBaseAdapter } from './base.js';

export const theiaSkillsAdapter = createBaseAdapter({
  name: 'theia-skills',
  tool: 'theia',
  subtype: 'skills',
  configPath: ['theia', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.agents/skills',
  mode: 'directory',
});
