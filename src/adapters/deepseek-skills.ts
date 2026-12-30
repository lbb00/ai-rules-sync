import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

const SUFFIXES = ['.md'];

/**
 * Adapter for DeepSeek Harness (dsh) skills.
 * Project: .dsh/skills/ (rank 100, takes precedence over .agents/skills/)
 * User (global): ~/.dsh/skills/ ($DSH_HOME/skills, rank 400)
 * Mode: hybrid — supports both <name>/SKILL.md directory bundles and flat <name>.md files.
 */
export const deepseekSkillsAdapter = createBaseAdapter({
  name: 'deepseek-skills',
  tool: 'deepseek',
  subtype: 'skills',
  configPath: ['deepseek', 'skills'],
  defaultSourceDir: '.dsh/skills',
  targetDir: '.dsh/skills',
  userTargetDir: '.dsh/skills',
  mode: 'hybrid',
  hybridFileSuffixes: SUFFIXES,
  resolveSource: createMultiSuffixResolver(SUFFIXES, 'Skill', { allowDirectoryMatch: true }),
  resolveTargetName: createSuffixAwareTargetResolver(SUFFIXES),
});
