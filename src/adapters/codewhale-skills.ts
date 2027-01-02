import { createBaseAdapter } from './base.js';

export const codewhaleSkillsAdapter = createBaseAdapter({
  name: 'codewhale-skills',
  tool: 'codewhale',
  subtype: 'skills',
  configPath: ['codewhale', 'skills'],
  defaultSourceDir: '.codewhale/skills',
  targetDir: '.codewhale/skills',
  userTargetDir: '.codewhale/skills',
  mode: 'directory',
});
