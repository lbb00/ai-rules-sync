import { createBaseAdapter } from './base.js';

export const zencoderSkillsAdapter = createBaseAdapter({
  name: 'zencoder-skills',
  tool: 'zencoder',
  subtype: 'skills',
  configPath: ['zencoder', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.agents/skills',
  mode: 'directory',
});
