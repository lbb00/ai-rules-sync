import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

/**
 * Adapter for Google Antigravity CLI (agy) scoped rules.
 * Project: .agents/rules/*.md (flat directory, YAML frontmatter with trigger/globs/description)
 * User (global): ~/.gemini/config/rules/*.md
 */
export const antigravityRulesAdapter = createBaseAdapter({
  name: 'antigravity-cli-rules',
  tool: 'antigravity-cli',
  subtype: 'rules',
  configPath: ['antigravity-cli', 'rules'],
  defaultSourceDir: '.agents/rules',
  targetDir: '.agents/rules',
  userTargetDir: '.gemini/config/rules',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Rule'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
