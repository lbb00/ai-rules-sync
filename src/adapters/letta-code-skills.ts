import { createBaseAdapter } from './base.js';

export const lettaCodeSkillsAdapter = createBaseAdapter({
  name: 'letta-code-skills',
  tool: 'letta-code',
  subtype: 'skills',
  configPath: ['letta-code', 'skills'],
  defaultSourceDir: '.letta/skills',
  targetDir: '.letta/skills',
  userTargetDir: '.letta/skills',
  mode: 'directory',
});
