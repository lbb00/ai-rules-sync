import { createBaseAdapter } from './base.js';

/**
 * Adapter for GitLab Duo Agent Platform skills.
 * Verified against https://docs.gitlab.com/user/duo_agent_platform/customize/agent_skills/
 */
export const gitlabDuoSkillsAdapter = createBaseAdapter({
  name: 'gitlab-duo-skills',
  tool: 'gitlab-duo',
  subtype: 'skills',
  configPath: ['gitlab-duo', 'skills'],
  defaultSourceDir: '.agents/skills',
  targetDir: '.agents/skills',
  userTargetDir: '.agents/skills',
  mode: 'directory',
});
