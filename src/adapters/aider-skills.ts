import { createBaseAdapter } from './base.js';

/**
 * Adapter for Aider skills (.aider/skills/).
 * Note: Audited against aider-chat@0.86.2, which does not ship a native .aider/skills loader
 * (Aider primarily uses CONVENTIONS.md — see aider-md). Kept for backwards compatibility.
 */
export const aiderSkillsAdapter = createBaseAdapter({
  name: 'aider-skills',
  tool: 'aider',
  subtype: 'skills',
  configPath: ['aider', 'skills'],
  defaultSourceDir: '.aider/skills',
  targetDir: '.aider/skills',
  mode: 'directory',
});
