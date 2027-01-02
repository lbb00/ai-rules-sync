import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const codewhaleCommandsAdapter = createBaseAdapter({
  name: 'codewhale-commands',
  tool: 'codewhale',
  subtype: 'commands',
  configPath: ['codewhale', 'commands'],
  defaultSourceDir: '.codewhale/commands',
  targetDir: '.codewhale/commands',
  userTargetDir: '.codewhale/commands',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Command'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
