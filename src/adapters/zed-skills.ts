import { createBaseAdapter } from './base.js';

/**
 * Adapter for Zed agent skills.
 * Verified in zed-industries/zed docs/src/ai/rules.md:34 & tool-permissions.md:157
 */
export const zedSkillsAdapter = createBaseAdapter({
  name: 'zed-skills',
  tool: 'zed',
  subtype: 'skills',
  configPath: ['zed', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.agents/skills',
  mode: 'directory',
});
