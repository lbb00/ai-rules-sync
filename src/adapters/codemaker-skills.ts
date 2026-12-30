import { createBaseAdapter } from './base.js';

export const codemakerSkillsAdapter = createBaseAdapter({
  name: 'codemaker-skills',
  tool: 'codemaker',
  subtype: 'skills',
  configPath: ['codemaker', 'skills'],
  defaultSourceDir: '.codemaker/skills',
  targetDir: '.codemaker/skills',
  userTargetDir: '.codemaker/skills',
  mode: 'directory',
});
