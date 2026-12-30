import { createBaseAdapter } from './base.js';

export const xumSkillsAdapter = createBaseAdapter({
  name: 'xum-skills',
  tool: 'xum',
  subtype: 'skills',
  configPath: ['xum', 'skills'],
  defaultSourceDir: '.xum/skills',
  targetDir: '.xum/skills',
  userTargetDir: '.xum/skills',
  mode: 'directory',
});
