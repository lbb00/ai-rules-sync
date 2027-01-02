import { createBaseAdapter, createMultiSuffixResolver, createSuffixAwareTargetResolver } from './base.js';

/**
 * Adapter for TRAE CN rules.
 * Project: .trae/rules/*.md | User (global): ~/.trae-cn/user_rules/*.md
 * Verified against https://docs.trae.cn/ide/rules
 */
export const traeCnRulesAdapter = createBaseAdapter({
  name: 'trae-cn-rules',
  tool: 'trae-cn',
  subtype: 'rules',
  configPath: ['trae-cn', 'rules'],
  defaultSourceDir: '.trae/rules',
  targetDir: '.trae/rules',
  userTargetDir: '.trae-cn/user_rules',
  mode: 'file',
  fileSuffixes: ['.md'],
  resolveSource: createMultiSuffixResolver(['.md'], 'Rule'),
  resolveTargetName: createSuffixAwareTargetResolver(['.md']),
});
