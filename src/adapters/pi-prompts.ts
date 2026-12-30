import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

/**
 * Adapter for Pi Coding Agent prompt templates.
 * Project: .pi/prompts/*.md
 * User (global): ~/.pi/agent/prompts/*.md
 */
export const piPromptsAdapter = createBaseAdapter({
  name: 'pi-prompts',
  tool: 'pi',
  subtype: 'prompts',
  configPath: ['pi', 'prompts'],
  defaultSourceDir: '.pi/prompts',
  targetDir: '.pi/prompts',
  userTargetDir: '.pi/agent/prompts',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Prompt'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
