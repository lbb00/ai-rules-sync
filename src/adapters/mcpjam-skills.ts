import { createBaseAdapter } from './base.js';

export const mcpjamSkillsAdapter = createBaseAdapter({
  name: 'mcpjam-skills',
  tool: 'mcpjam',
  subtype: 'skills',
  configPath: ['mcpjam', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.agents/skills',
  mode: 'directory',
});
