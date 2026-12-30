import { createBaseAdapter } from './base.js';

export const forgecodeSkillsAdapter = createBaseAdapter({
  name: 'forgecode-skills',
  tool: 'forgecode',
  subtype: 'skills',
  configPath: ['forgecode', 'skills'],
  defaultSourceDir: '.forge/skills',
  targetDir: '.forge/skills',
  userTargetDir: '.agents/skills',
  mode: 'directory',
});
