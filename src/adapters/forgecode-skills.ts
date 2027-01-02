import { createBaseAdapter } from './base.js';

/**
 * Adapter for ForgeCode skills.
 * Project: .forge/skills | User (global): ~/forge/skills
 * Verified in antinomyhq/forge README.md:348-349
 */
export const forgecodeSkillsAdapter = createBaseAdapter({
  name: 'forgecode-skills',
  tool: 'forgecode',
  subtype: 'skills',
  configPath: ['forgecode', 'skills'],
  defaultSourceDir: '.forge/skills',
  targetDir: '.forge/skills',
  userTargetDir: 'forge/skills',
  mode: 'directory',
});
