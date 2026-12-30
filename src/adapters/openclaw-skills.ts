import { createBaseAdapter } from './base.js';

export const openclawSkillsAdapter = createBaseAdapter({
  name: 'openclaw-skills',
  tool: 'openclaw',
  subtype: 'skills',
  configPath: ['openclaw', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.openclaw/skills',
  mode: 'directory',
});
