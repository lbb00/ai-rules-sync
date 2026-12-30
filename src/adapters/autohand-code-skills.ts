import { createBaseAdapter } from './base.js';

export const autohandCodeSkillsAdapter = createBaseAdapter({
  name: 'autohand-code-skills',
  tool: 'autohand-code',
  subtype: 'skills',
  configPath: ['autohand-code', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.agents/skills',
  mode: 'directory',
});
