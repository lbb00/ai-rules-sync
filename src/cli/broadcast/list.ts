import chalk from 'chalk';
import { exitWithCode } from '../runner.js';
import { SyncAdapter } from '../../adapters/types.js';
import { cliNameForTool } from '../../adapters/cli-groups.js';
import { getCombinedProjectConfig, getConfigSectionWithFallback } from '../../project-config.js';
import { getUserProjectConfig } from '../../config.js';
import { ExitCode } from '../errors.js';
import { emitCommandError, emitJson } from '../output.js';
import { isJsonMode } from '../runtime.js';
import { resolveConfiguredScopeAdapters } from './scope.js';

export interface ListCmdOptions {
  tools?: string[];
  all?: boolean;
  profile?: string;
  global?: boolean;
  user?: boolean;
  json?: boolean;
}

export async function runList(
  groupName: string,
  groupMembers: SyncAdapter[],
  options: ListCmdOptions
): Promise<void> {
  try {
    const isGlobal = !!(options.global || options.user);
    const targets = await resolveConfiguredScopeAdapters(groupName, groupMembers, options);
    const config = isGlobal ? await getUserProjectConfig() : await getCombinedProjectConfig(process.cwd());

    const rows = targets.map(adapter => {
      // adapter.configPath, not [adapter.tool, adapter.subtype] — see the
      // comment on isEntryConfigured above for why (agents-md).
      const section = getConfigSectionWithFallback(config, adapter.configPath[0], adapter.configPath[1]);
      return {
        tool: adapter.tool,
        cliName: cliNameForTool(adapter.tool),
        configured: Object.keys(section).sort()
      };
    });

    if (options.json || isJsonMode()) {
      emitJson({
        ok: true,
        command: `${groupName}.list`,
        exitCode: ExitCode.SUCCESS,
        group: groupName,
        scope: isGlobal ? 'user' : 'project',
        tools: rows,
        errors: [],
      });
      return;
    }

    console.log(chalk.bold(`\n${groupName} (${isGlobal ? 'user' : 'project'} config):\n`));
    for (const row of rows) {
      const label = row.configured.length > 0 ? row.configured.join(', ') : chalk.gray('(none)');
      console.log(`  ${row.cliName.padEnd(12)} ${String(row.configured.length).padEnd(3)} configured -> ${label}`);
    }
  } catch (error: any) {
    const code = emitCommandError(`${groupName}.list`, error, { json: Boolean(options.json || isJsonMode()) });
    exitWithCode(code);
  }
}

