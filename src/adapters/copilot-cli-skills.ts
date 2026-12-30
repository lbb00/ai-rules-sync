import { createBaseAdapter } from './base.js';

export const copilotCliSkillsAdapter = createBaseAdapter({
  name: 'copilot-cli-skills',
  tool: 'copilot-cli',
  subtype: 'skills',
  configPath: ['copilot-cli', 'skills'],
  defaultSourceDir: '.github/skills',
  targetDir: '.github/skills',
  userTargetDir: '.copilot/skills',
  mode: 'directory',
});
