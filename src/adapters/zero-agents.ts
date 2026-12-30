import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const zeroAgentsAdapter = createBaseAdapter({
  name: 'zero-agents',
  tool: 'zero',
  subtype: 'agents',
  configPath: ['zero', 'agents'],
  defaultSourceDir: '.zero/specialists',
  targetDir: '.zero/specialists',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Specialist'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
