import { createBaseAdapter } from './base.js';

export const taktSkillsAdapter = createBaseAdapter({
  name: 'takt-skills',
  tool: 'takt',
  subtype: 'skills',
  configPath: ['takt', 'skills'],
  defaultSourceDir: '.takt/facets/knowledge',
  targetDir: '.takt/facets/knowledge',
  userTargetDir: '.takt/facets/knowledge',
  mode: 'directory',
});
