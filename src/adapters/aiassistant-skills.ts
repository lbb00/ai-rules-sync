import { createBaseAdapter } from './base.js';

export const aiassistantSkillsAdapter = createBaseAdapter({
  name: 'aiassistant-skills',
  tool: 'aiassistant',
  subtype: 'skills',
  configPath: ['aiassistant', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.agents/skills',
  mode: 'directory',
});
