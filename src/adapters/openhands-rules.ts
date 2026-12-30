import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const openhandsRulesAdapter = createBaseAdapter({
  name: 'openhands-rules',
  tool: 'openhands',
  subtype: 'rules',
  configPath: ['openhands', 'rules'],
  defaultSourceDir: '.openhands/skills/rules',
  targetDir: '.openhands/skills/rules',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Rule'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
