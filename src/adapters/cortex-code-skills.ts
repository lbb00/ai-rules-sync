import { createBaseAdapter } from './base.js';

export const cortexCodeSkillsAdapter = createBaseAdapter({
  name: 'cortex-code-skills',
  tool: 'cortex-code',
  subtype: 'skills',
  configPath: ['cortex-code', 'skills'],
  defaultSourceDir: '.cortex/skills',
  targetDir: '.cortex/skills',
  userTargetDir: '.snowflake/cortex/skills',
  mode: 'directory',
});
