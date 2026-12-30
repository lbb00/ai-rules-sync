import { createBaseAdapter } from './base.js';

export const minimaxCodeSkillsAdapter = createBaseAdapter({
  name: 'minimax-code-skills',
  tool: 'minimax-code',
  subtype: 'skills',
  configPath: ['minimax-code', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.agents/skills',
  mode: 'directory',
});
