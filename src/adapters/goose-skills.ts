import { createBaseAdapter } from './base.js';

/**
 * Adapter for Goose skills.
 * Project: .goose/skills/
 * User (global): ~/.agents/skills/
 */
export const gooseSkillsAdapter = createBaseAdapter({
  name: 'goose-skills',
  tool: 'goose',
  subtype: 'skills',
  configPath: ['goose', 'skills'],
  defaultSourceDir: '.goose/skills',
  targetDir: '.goose/skills',
  userTargetDir: '.agents/skills',
  mode: 'directory',
});
