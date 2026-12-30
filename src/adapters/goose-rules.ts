import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const gooseRulesAdapter = createBaseAdapter({
  name: 'goose-rules',
  tool: 'goose',
  subtype: 'rules',
  configPath: ['goose', 'rules'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.config/goose',
  mode: 'file',
  fileSuffixes: ['.goosehints','.md'],
  resolveSource: createMultiSuffixResolver(['.goosehints','.md'], 'Rule'),
  resolveTargetName: createSuffixAwareTargetResolver(['.goosehints','.md']),
});
