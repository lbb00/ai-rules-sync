import { createBaseAdapter } from './base.js';

export const tabnineSkillsAdapter = createBaseAdapter({
  name: 'tabnine-skills',
  tool: 'tabnine',
  subtype: 'skills',
  configPath: ['tabnine', 'skills'],
  defaultSourceDir: '.tabnine/agent/skills',
  targetDir: '.tabnine/agent/skills',
  userTargetDir: '.tabnine/agent/skills',
  mode: 'directory',
});
