import { createBaseAdapter } from './base.js';

export const openhandsSkillsAdapter = createBaseAdapter({
  name: 'openhands-skills',
  tool: 'openhands',
  subtype: 'skills',
  configPath: ['openhands', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.agents/skills',
  mode: 'directory',
});
