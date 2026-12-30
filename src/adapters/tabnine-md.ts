import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const tabnineMdAdapter = createBaseAdapter({
  name: 'tabnine-md',
  tool: 'tabnine',
  subtype: 'md',
  configPath: ['tabnine', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.tabnine/agent',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'TABNINE.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
