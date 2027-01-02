import { createBaseAdapter } from './base.js';

export const muxSkillsAdapter = createBaseAdapter({
  name: 'mux-skills',
  tool: 'mux',
  subtype: 'skills',
  configPath: ['mux', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.agents/skills',
  mode: 'directory',
});
