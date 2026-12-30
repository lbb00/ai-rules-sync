import { createBaseAdapter } from './base.js';

/**
 * Adapter for Pi Coding Agent skills.
 * Project: .pi/skills/
 * User (global): ~/.pi/agent/skills/
 */
export const piSkillsAdapter = createBaseAdapter({
  name: 'pi-skills',
  tool: 'pi',
  subtype: 'skills',
  configPath: ['pi', 'skills'],
  defaultSourceDir: '.pi/skills',
  targetDir: '.pi/skills',
  userTargetDir: '.pi/agent/skills',
  mode: 'directory',
});
