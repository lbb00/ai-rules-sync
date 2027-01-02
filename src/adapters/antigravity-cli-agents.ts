import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

/**
 * Adapter for Google Antigravity CLI (agy) custom agents.
 * Project: .agents/agents/*.md
 * User (global): ~/.gemini/config/agents/*.md
 * Verified against https://antigravity.google/docs/customization-discovery.md
 */
export const antigravityAgentsAdapter = createBaseAdapter({
  name: 'antigravity-cli-agents',
  tool: 'antigravity-cli',
  subtype: 'agents',
  configPath: ['antigravity-cli', 'agents'],
  defaultSourceDir: '.agents/agents',
  targetDir: '.agents/agents',
  userTargetDir: '.gemini/config/agents',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
