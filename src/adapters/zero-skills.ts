import { createBaseAdapter } from './base.js';

export const zeroSkillsAdapter = createBaseAdapter({
  name: 'zero-skills',
  tool: 'zero',
  subtype: 'skills',
  configPath: ['zero', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.local/share/zero/skills',
  mode: 'directory',
});
