import { createBaseAdapter } from './base.js';

export const commandCodeSkillsAdapter = createBaseAdapter({
  name: 'command-code-skills',
  tool: 'command-code',
  subtype: 'skills',
  configPath: ['command-code', 'skills'],
  defaultSourceDir: '.commandcode/skills',
  targetDir: '.commandcode/skills',
  userTargetDir: '.commandcode/skills',
  mode: 'directory',
});
