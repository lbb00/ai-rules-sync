import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const piMdAdapter = createBaseAdapter({
  name: 'pi-md',
  tool: 'pi',
  subtype: 'md',
  configPath: ['pi', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: '.pi/agent',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
