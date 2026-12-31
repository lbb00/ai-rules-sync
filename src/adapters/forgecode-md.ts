import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

/**
 * Adapter for ForgeCode AGENTS.md instructions.
 * Project: ./AGENTS.md | User (global): ~/forge/AGENTS.md
 * Verified against antinomyhq/forge README.md & crates/forge_services/src/instructions.rs
 */
export const forgecodeMdAdapter = createBaseAdapter({
  name: 'forgecode-md',
  tool: 'forgecode',
  subtype: 'md',
  configPath: ['forgecode', 'md'],
  defaultSourceDir: '.',
  targetDir: '.',
  userTargetDir: 'forge',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'AGENTS.md'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
