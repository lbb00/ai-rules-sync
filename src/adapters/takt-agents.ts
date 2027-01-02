import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

export const taktAgentsAdapter = createBaseAdapter({
  name: 'takt-agents',
  tool: 'takt',
  subtype: 'agents',
  configPath: ['takt', 'agents'],
  defaultSourceDir: '.takt/facets/personas',
  targetDir: '.takt/facets/personas',
  userTargetDir: '.takt/facets/personas',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Persona'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
