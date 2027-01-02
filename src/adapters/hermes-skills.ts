import { createBaseAdapter } from './base.js';

/**
 * Adapter for Hermes Agent skills.
 * Project: .agents/skills/
 * User (global): ~/.hermes/skills/
 */
export const hermesSkillsAdapter = createBaseAdapter({
  name: 'hermes-skills',
  tool: 'hermes',
  subtype: 'skills',
  configPath: ['hermes', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.hermes/skills',
  mode: 'directory',
});
