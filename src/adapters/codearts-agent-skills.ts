import { createBaseAdapter } from './base.js';

export const codeartsAgentSkillsAdapter = createBaseAdapter({
  name: 'codearts-agent-skills',
  tool: 'codearts-agent',
  subtype: 'skills',
  configPath: ['codearts-agent', 'skills'],
  defaultSourceDir: '.codeartsdoer/skills',
  targetDir: '.codeartsdoer/skills',
  userTargetDir: '.codeartsdoer/skills',
  mode: 'directory',
});
