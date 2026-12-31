#!/usr/bin/env node
import { Command, Help } from 'commander';
import { checkAndPromptCompletion } from './completion.js';
import { adapterRegistry } from './adapters/index.js';
import { cliNameForTool } from './adapters/cli-groups.js';
import { registerToolGroup } from './cli/tool-group.js';
import { registerBroadcastGroups } from './cli/broadcast.js';
import { getFormattedVersion, getVersionInfo } from './commands/version.js';
import { CliError, CliExitSignal, ExitCode } from './errors.js';
import { getLogger } from './logger.js';
import { loadPlugins } from './plugins/index.js';
import { configureRuntime, initRuntimeFromArgv, isJsonMode } from './runtime.js';
import { emitCommandError, emitJson } from './cli/output.js';
import { buildCliSchema } from './cli/schema.js';
import { registerUseCommand } from './cli/commands/use.js';
import { registerQueryCommands } from './cli/commands/query.js';
import { registerHealthCommands } from './cli/commands/health.js';
import { registerLifecycleCommands } from './cli/commands/lifecycle.js';
import { registerIntrospectionCommands } from './cli/commands/introspection.js';
import { registerUtilityCommands } from './cli/commands/utility.js';
import { registerConfigCommands } from './cli/commands/config.js';
import { registerPluginCommands } from './cli/commands/plugin.js';

initRuntimeFromArgv(process.argv);

const versionInfo = await getVersionInfo();

function createProgram(): Command {
  const program = new Command();

  program
    .enablePositionalOptions()
    .name('ais')
    .description('AI Rules Sync - Sync agent rules from git repository')
    .version(versionInfo.projectVersion, '-v, --version', 'Display version information')
    .option('-t, --target <repoName>', 'Specify target rule repository (name or URL)')
    .option('--no-input', 'Disable interactive prompts and fail fast if input is required')
    .option('--non-interactive', 'Alias for --no-input')
    .option('-y, --yes', 'Automatically answer yes to non-destructive prompts')
    .option('--json', 'Output machine-readable JSON to stdout (implies --no-input)')
    .option('--allow-plugins', 'Allow loading plugins declared in project ai-rules-sync.json')
    .option('--no-plugins', 'Disable all plugin loading for this command')
    .hook('preAction', (thisCommand, actionCommand) => {
      const globalOpts = thisCommand.opts();
      const localOpts = actionCommand.opts();
      configureRuntime({
        json: Boolean(globalOpts.json || localOpts.json || isJsonMode()),
        noInput: Boolean(globalOpts.input === false || globalOpts.nonInteractive),
        yes: Boolean(globalOpts.yes),
      });
    });

  // ============ Core CLI commands ============
  registerUseCommand(program);
  registerQueryCommands(program, versionInfo);
  registerHealthCommands(program);
  registerLifecycleCommands(program);
  registerIntrospectionCommands(program, versionInfo);
  registerPluginCommands(program);

  // ============ Tool command groups (registry-driven, sorted A-Z by CLI name) ============
  const allTools = Array.from(new Set(adapterRegistry.all().map(a => a.tool)))
    .sort((a, b) => cliNameForTool(a).localeCompare(cliNameForTool(b)));
  for (const tool of allTools) {
    registerToolGroup(program, tool);
  }

  // ============ Broadcast command groups (registry-driven, sorted A-Z) ============
  registerBroadcastGroups(program);

  // ============ Top-level --help: fold tool groups into one A-Z index line ============
  const toolCliNames = new Set(allTools.map(cliNameForTool));
  program.configureHelp({
    visibleCommands: (cmd) =>
      new Help()
        .visibleCommands(cmd)
        .filter(c => !toolCliNames.has(c.name()) && c.name() !== '_complete')
        .sort((a, b) => a.name().localeCompare(b.name()))
  });
  program.addHelpText('after', () =>
    `\nTools (A-Z): ${[...toolCliNames].sort((a, b) => a.localeCompare(b)).join(', ')} (ais <tool> --help for details)\n` +
    `Agent introspection: ais schema | ais --help --json | ais skill\n`
  );

  // ============ Utility & configuration commands ============
  registerUtilityCommands(program);
  registerConfigCommands(program);

  // ============ Commander error handling for semantic exit code 2 & JSON errors ============
  program.exitOverride();
  if (isJsonMode()) {
    program.configureOutput({
      writeErr: () => {},
    });
  }

  return program;
}

// ============ Run CLI ============
async function main(): Promise<number> {
  // Only intercept top-level -v / --version (argv[2]) so subcommands like
  // `ais git commit -v` or `ais git log --version` pass through to git cleanly.
  if (process.argv.length >= 3 && (process.argv[2] === '-v' || process.argv[2] === '--version')) {
    if (process.argv.includes('--json')) {
      emitJson({
        ok: true,
        command: 'version',
        exitCode: ExitCode.SUCCESS,
        version: versionInfo.projectVersion,
        linkanyVersion: versionInfo.linkanyVersion,
        errors: [],
      });
    } else {
      const output = await getFormattedVersion();
      console.log(output);
    }
    return ExitCode.SUCCESS;
  }

  const rawArgs = process.argv.slice(2);
  const positionalArgs = rawArgs.filter(arg => !arg.startsWith('-'));
  const firstCommand = positionalArgs[0];
  const secondCommand = positionalArgs[1];
  const isGitPassthrough = firstCommand === 'git';
  const isPluginManagementCmd = firstCommand === 'plugin';
  const isPluginTrustMutation =
    isPluginManagementCmd && (secondCommand === 'trust' || secondCommand === 'untrust');
  const allowPlugins = !isGitPassthrough && rawArgs.includes('--allow-plugins');
  const noPlugins = !isGitPassthrough && rawArgs.includes('--no-plugins');

  // Load ESM plugins before registering Commander tool groups so custom adapters
  // are available across dynamic tool commands, install, add-all, list, status, and schema.
  // Skip loading for `ais git` passthrough and `ais plugin trust/untrust` so users can
  // always revoke a broken plugin without being blocked by its load error.
  if (!isGitPassthrough && !isPluginTrustMutation) {
    try {
      await loadPlugins({
        cwd: process.cwd(),
        allowPlugins,
        noPlugins,
        quietUntrustedWarning: isPluginManagementCmd,
        logger: getLogger(),
      });
    } catch (error: unknown) {
      return emitCommandError('plugin', error, { json: isJsonMode() });
    }
  }

  const program = createProgram();

  // Support `ais --help --json` (and `ais <subcommand> --help --json`) as schema alias
  if (rawArgs.includes('--json') && (rawArgs.includes('--help') || rawArgs.includes('-h'))) {
    const cmdSegments = rawArgs.filter(arg => !arg.startsWith('-'));
    const schema = buildCliSchema(program, versionInfo.projectVersion, cmdSegments.length > 0 ? cmdSegments : undefined);
    if (schema.ok === false) {
      return emitCommandError('help', new CliError(String(schema.error), {
        code: 'INVALID_USAGE',
        exitCode: ExitCode.INVALID_USAGE,
      }), { json: true });
    }
    emitJson(schema);
    return ExitCode.SUCCESS;
  }

  // Never block on first-run completion prompt for introspection/help/non-interactive/JSON runs
  const skipCompletion =
    rawArgs.includes('--help') ||
    rawArgs.includes('-h') ||
    firstCommand === 'schema' ||
    firstCommand === 'skill' ||
    firstCommand === '_complete' ||
    firstCommand === 'completion' ||
    firstCommand === 'plugin';

  if (!skipCompletion) {
    await checkAndPromptCompletion();
  }

  // Allow --allow-plugins / --no-plugins in any position (except inside `ais git` passthrough)
  const parseArgv = isGitPassthrough
    ? process.argv
    : [
        process.argv[0],
        process.argv[1],
        ...rawArgs.filter(a => a === '--allow-plugins' || a === '--no-plugins'),
        ...rawArgs.filter(a => a !== '--allow-plugins' && a !== '--no-plugins'),
      ];

  try {
    await program.parseAsync(parseArgv);
    return ExitCode.SUCCESS;
  } catch (error: any) {
    if (error instanceof CliExitSignal) {
      return error.exitCode;
    }
    if (error?.code === 'commander.helpDisplayed' || error?.code === 'commander.version') {
      return ExitCode.SUCCESS;
    }
    return emitCommandError('cli', error, { json: isJsonMode() });
  }
}

const finalExitCode = await main();
if (finalExitCode !== ExitCode.SUCCESS) {
  process.exit(finalExitCode);
}
