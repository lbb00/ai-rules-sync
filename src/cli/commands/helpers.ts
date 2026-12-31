import chalk from 'chalk';
import { adapterRegistry } from '../../adapters/index.js';
import { cliNameForTool } from '../../adapters/cli-groups.js';
import type { SyncAdapter } from '../../adapters/types.js';
import type { ProjectConfig } from '../../project-config.js';

export function collect(value: string, previous: string[]): string[] {
  return previous ? previous.concat([value]) : [value];
}

export function getAdapterEntryCount(config: ProjectConfig, adapter: SyncAdapter): number {
  const [topLevel, subLevel] = adapter.configPath;

  const topConfig = (config as any)[topLevel];
  if (!topConfig || typeof topConfig !== 'object') {
    return 0;
  }

  const section = topConfig[subLevel];
  if (!section || typeof section !== 'object') {
    return 0;
  }

  return Object.keys(section).length;
}

export function collectToolCounts(config: ProjectConfig): { perTool: Record<string, number>; total: number } {
  const raw: Record<string, number> = {};
  let total = 0;

  for (const adapter of adapterRegistry.all()) {
    const count = getAdapterEntryCount(config, adapter);
    if (count === 0) {
      continue;
    }
    raw[adapter.tool] = (raw[adapter.tool] || 0) + count;
    total += count;
  }

  const perTool: Record<string, number> = {};
  for (const key of Object.keys(raw).sort((a, b) => a.localeCompare(b))) {
    perTool[key] = raw[key];
  }

  return { perTool, total };
}

export function formatCheckStatus(status: string): string {
  switch (status) {
    case 'up-to-date':
      return chalk.green('up-to-date');
    case 'update-available':
      return chalk.yellow('update-available');
    case 'diverged':
      return chalk.yellow('diverged');
    case 'ahead':
      return chalk.blue('ahead');
    case 'no-upstream':
      return chalk.gray('no-upstream');
    case 'no-default-branch':
      return chalk.red('no-default-branch');
    case 'missing-local':
      return chalk.yellow('missing-local');
    case 'not-configured':
      return chalk.yellow('not-configured');
    default:
      return chalk.red(status);
  }
}

export const sortedToolCliNames = Array.from(
  new Set(adapterRegistry.all().map(a => cliNameForTool(a.tool)))
).sort((a, b) => a.localeCompare(b));

