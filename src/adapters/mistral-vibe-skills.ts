import { createBaseAdapter } from './base.js';

export const mistralVibeSkillsAdapter = createBaseAdapter({
  name: 'mistral-vibe-skills',
  tool: 'mistral-vibe',
  subtype: 'skills',
  configPath: ['mistral-vibe', 'skills'],
  defaultSourceDir: '.vibe/skills',
  targetDir: '.vibe/skills',
  userTargetDir: '.vibe/skills',
  mode: 'directory',
});
