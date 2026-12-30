import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const copilotCliAgentsAdapter = createBaseAdapter({
  name: 'copilot-cli-agents',
  tool: 'copilot-cli',
  subtype: 'agents',
  configPath: ['copilot-cli', 'agents'],
  defaultSourceDir: '.github/agents',
  targetDir: '.github/agents',
  userTargetDir: '.copilot/agents',
  mode: 'file',
  fileSuffixes: ['.agent.md','.md'],
  resolveSource: createMultiSuffixResolver(['.agent.md','.md'], 'Agent'),
  resolveTargetName: createSuffixAwareTargetResolver(['.agent.md','.md']),
});
