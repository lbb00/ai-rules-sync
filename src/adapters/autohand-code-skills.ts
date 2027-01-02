import { createBaseAdapter } from './base.js';

/**
 * Adapter for Autohand Code CLI skills.
 * Native paths verified in autohandai/code-cli src/skills/types.ts:23-24
 */
export const autohandCodeSkillsAdapter = createBaseAdapter({
  name: 'autohand-code-skills',
  tool: 'autohand-code',
  subtype: 'skills',
  configPath: ['autohand-code', 'skills'],
  defaultSourceDir: '.autohand/skills',
  targetDir: '.autohand/skills',
  userTargetDir: '.autohand/skills',
  mode: 'directory',
});
