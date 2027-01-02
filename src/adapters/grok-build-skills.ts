import { createBaseAdapter } from './base.js';

export const grokBuildSkillsAdapter = createBaseAdapter({
  name: 'grok-build-skills',
  tool: 'grok-build',
  subtype: 'skills',
  configPath: ['grok-build', 'skills'],
  defaultSourceDir: '.grok/skills',
  targetDir: '.grok/skills',
  userTargetDir: '.grok/skills',
  mode: 'directory',
});
