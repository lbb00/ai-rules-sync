import { createBaseAdapter } from './base.js';

export const kodeSkillsAdapter = createBaseAdapter({
  name: 'kode-skills',
  tool: 'kode',
  subtype: 'skills',
  configPath: ['kode', 'skills'],
  defaultSourceDir: '.kode/skills',
  targetDir: '.kode/skills',
  userTargetDir: '.kode/skills',
  mode: 'directory',
});
