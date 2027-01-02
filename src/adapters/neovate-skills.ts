import { createBaseAdapter } from './base.js';

export const neovateSkillsAdapter = createBaseAdapter({
  name: 'neovate-skills',
  tool: 'neovate',
  subtype: 'skills',
  configPath: ['neovate', 'skills'],
  defaultSourceDir: '.neovate/skills',
  targetDir: '.neovate/skills',
  userTargetDir: '.neovate/skills',
  mode: 'directory',
});
