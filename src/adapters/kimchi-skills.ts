import { createBaseAdapter } from './base.js';

export const kimchiSkillsAdapter = createBaseAdapter({
  name: 'kimchi-skills',
  tool: 'kimchi',
  subtype: 'skills',
  configPath: ['kimchi', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.agents/skills',
  mode: 'directory',
});
