import { createBaseAdapter } from './base.js';

export const androidStudioSkillsAdapter = createBaseAdapter({
  name: 'android-studio-skills',
  tool: 'android-studio',
  subtype: 'skills',
  configPath: ['android-studio', 'skills'],
  defaultSourceDir: '.android-studio/skills',
  targetDir: '.android-studio/skills',
  userTargetDir: '.android-studio/skills',
  mode: 'directory',
});
