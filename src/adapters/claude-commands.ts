import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const claudeCommandsAdapter = createBaseAdapter({
  name: 'claude-commands',
  tool: 'claude',
  subtype: 'commands',
  configPath: ['claude', 'commands'],
  defaultSourceDir: '.claude/commands',
  targetDir: '.claude/commands',
  userTargetDir: '.claude/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
