import { Command } from 'commander';
import { adapterRegistry } from '../../adapters/index.js';
import { BROADCAST_GROUPS, cliNameForTool } from '../../adapters/cli-groups.js';
import { collectTools } from './scope.js';
import { runAdd, type AddCmdOptions } from './add.js';
import { runAddAll, type AddAllCmdOptions } from './add-all.js';
import { runRemove, type RemoveCmdOptions } from './remove.js';
import { runList, type ListCmdOptions } from './list.js';

/**
 * Registers `ais <group> add/remove/list` for every BROADCAST_GROUPS entry.
 * Group names and membership come entirely from cli-groups.ts — this module
 * only wires them into Commander, it doesn't decide what a group covers.
 */
export function registerBroadcastGroups(program: Command): void {
  for (const groupName of Object.keys(BROADCAST_GROUPS).sort((a, b) => a.localeCompare(b))) {
    const groupMembers = adapterRegistry.all().filter(adapter => BROADCAST_GROUPS[groupName].includes(adapter.subtype));
    const cliNames = groupMembers.map(a => cliNameForTool(a.tool)).sort();

    const group = program
      .command(groupName)
      .description(`Broadcast ${groupName} across tools (${cliNames.join(', ')})`);

    group
      .command('add <name> [alias]')
      .description(`Add a ${groupName} entry to one or more tools (comma-separate <name> for several at once; alias only applies to a single name)`)
      .option('--tools <list>', 'Comma-separated CLI tool names, repeatable', collectTools)
      .option('--all', `Target every tool with a ${groupName} adapter`)
      .option('--profile <name>', 'Use a configured global tool profile')
      .option('-g, --global', 'Write to user config (~/.config/ai-rules-sync/user.json)')
      .option('-u, --user', 'Alias for --global')
      .option('-l, --local', 'Add to ai-rules-sync.local.json (private)')
      .option('--link-mode <mode>', 'Link strategy: auto, symlink, junction, hardlink, or copy')
      .option('--dry-run', 'Preview without making changes')
      .option('--strict', 'Fail instead of warning when a tool has no matching repo entry')
      .option('--json', 'Structured JSON output instead of text')
      .action((name: string, alias: string | undefined, options: AddCmdOptions) =>
        runAdd(groupName, groupMembers, program, name, alias, options)
      );

    group
      .command('add-all')
      .description(`Discover and add every ${groupName} entry from the repo to one or more tools`)
      .option('--tools <list>', 'Comma-separated CLI tool names, repeatable', collectTools)
      .option('--all', `Target every tool with a ${groupName} adapter`)
      .option('--profile <name>', 'Use a configured global tool profile')
      .option('-g, --global', 'Write to user config (~/.config/ai-rules-sync/user.json)')
      .option('-u, --user', 'Alias for --global')
      .option('-l, --local', 'Add to ai-rules-sync.local.json (private)')
      .option('--link-mode <mode>', 'Link strategy: auto, symlink, junction, hardlink, or copy')
      .option('--dry-run', 'Preview without making changes')
      .option('-f, --force', 'Re-add entries that are already configured')
      .option('--json', 'Structured JSON output instead of text')
      .action((options: AddAllCmdOptions) => runAddAll(groupName, groupMembers, program, options));

    group
      .command('remove <alias>')
      .alias('rm')
      .description(`Remove a ${groupName} entry from one or more tools (comma-separate <alias> for several at once)`)
      .option('--tools <list>', 'Comma-separated CLI tool names, repeatable', collectTools)
      .option('--all', `Target every tool with a ${groupName} adapter`)
      .option('--profile <name>', 'Use a configured global tool profile')
      .option('-g, --global', 'Remove from user config')
      .option('-u, --user', 'Alias for --global')
      .option('--dry-run', 'Preview without making changes')
      .option('--json', 'Structured JSON output instead of text')
      .action((alias: string, options: RemoveCmdOptions) => runRemove(groupName, groupMembers, alias, options));

    group
      .command('list')
      .alias('ls')
      .description(`List configured ${groupName} entries per tool`)
      .option('--tools <list>', 'Comma-separated CLI tool names, repeatable', collectTools)
      .option('--all', `Target every tool with a ${groupName} adapter`)
      .option('--profile <name>', 'Use a configured global tool profile')
      .option('-g, --global', 'Read from user config')
      .option('-u, --user', 'Alias for --global')
      .option('--json', 'Structured JSON output instead of text')
      .action((options: ListCmdOptions) => runList(groupName, groupMembers, options));
  }
}

