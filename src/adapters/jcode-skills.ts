import { createBaseAdapter } from './base.js';

export const jcodeSkillsAdapter = createBaseAdapter({
  name: 'jcode-skills',
  tool: 'jcode',
  subtype: 'skills',
  configPath: ['jcode', 'skills'],
  defaultSourceDir: '.jcode/skills',
  targetDir: '.jcode/skills',
  userTargetDir: '.jcode/skills',
  mode: 'directory',
});
