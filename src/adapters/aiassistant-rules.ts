import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const aiassistantRulesAdapter = createBaseAdapter({
  name: 'aiassistant-rules',
  tool: 'aiassistant',
  subtype: 'rules',
  configPath: ['aiassistant', 'rules'],
  defaultSourceDir: '.aiassistant/rules',
  targetDir: '.aiassistant/rules',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Rule'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
