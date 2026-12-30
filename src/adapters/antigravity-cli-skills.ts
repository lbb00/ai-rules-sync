import { createBaseAdapter } from './base.js';

/**
 * Adapter for Google Antigravity CLI (agy) skills.
 * Project: .agents/skills/
 * User (global): ~/.gemini/config/skills/ (takes precedence over ~/.agents/skills/)
 */
export const antigravitySkillsAdapter = createBaseAdapter({
  name: 'antigravity-cli-skills',
  tool: 'antigravity-cli',
  subtype: 'skills',
  configPath: ['antigravity-cli', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.gemini/config/skills',
  mode: 'directory',
});
