// ============================================================================
// AUTO-GENERATED FILE — DO NOT EDIT DIRECTLY.
// Source of truth: spec/*.json
// Regenerate with: npm run spec:gen
// Verify with:     npm run spec:check
// ============================================================================
export interface SpecExitCode {
  readonly code: 0 | 1 | 2 | 3 | 4;
  readonly name: string;
  readonly description: string;
}

export interface SpecGlobalOption {
  readonly flags: string;
  readonly short?: string;
  readonly long?: string;
  readonly required: boolean;
  readonly description: string;
}

export interface SpecCommandSummary {
  readonly name: string;
  readonly aliases: readonly string[];
  readonly description: string;
  readonly supportsJson: boolean;
  readonly supportsDryRun: boolean;
  readonly mutates: boolean;
  readonly subcommands: readonly string[];
}

export const SPEC_EXIT_CODES: readonly SpecExitCode[] = [
  {
    "code": 0,
    "name": "SUCCESS",
    "description": "Command succeeded (including idempotent no-op and successful --dry-run)."
  },
  {
    "code": 1,
    "name": "GENERAL_ERROR",
    "description": "General runtime error or non-conflict doctor issue (missing/stale)."
  },
  {
    "code": 2,
    "name": "INVALID_USAGE",
    "description": "Invalid CLI arguments/options, unknown tool/profile, malformed/unsupported config, or interactive prompt required in non-interactive mode."
  },
  {
    "code": 3,
    "name": "CONFLICT",
    "description": "Target conflict (real file/directory at symlink path, existing file without --force, or doctor conflict)."
  },
  {
    "code": 4,
    "name": "GIT_ERROR",
    "description": "Git operation, authentication, or remote network failure."
  }
];

export const SPEC_CLI_LINK_MODES = ["auto","symlink","junction","hardlink","copy"] as const;

export const SPEC_GLOBAL_OPTIONS: readonly SpecGlobalOption[] = [
  {
    "flags": "-v, --version",
    "short": "-v",
    "long": "--version",
    "required": false,
    "description": "Display version information"
  },
  {
    "flags": "-t, --target <repoName>",
    "short": "-t",
    "long": "--target",
    "required": true,
    "description": "Specify target rule repository (name or URL)"
  },
  {
    "flags": "--no-input",
    "long": "--no-input",
    "required": false,
    "description": "Disable interactive prompts and fail fast if input is required"
  },
  {
    "flags": "--non-interactive",
    "long": "--non-interactive",
    "required": false,
    "description": "Alias for --no-input"
  },
  {
    "flags": "-y, --yes",
    "short": "-y",
    "long": "--yes",
    "required": false,
    "description": "Automatically answer yes to non-destructive prompts"
  },
  {
    "flags": "--json",
    "long": "--json",
    "required": false,
    "description": "Output machine-readable JSON to stdout (implies --no-input)"
  },
  {
    "flags": "--allow-plugins",
    "long": "--allow-plugins",
    "required": false,
    "description": "Allow loading plugins declared in project ai-rules-sync.json"
  },
  {
    "flags": "--no-plugins",
    "long": "--no-plugins",
    "required": false,
    "description": "Disable all plugin loading for this command"
  }
];

export const SPEC_BROADCAST_GROUPS: Readonly<Record<string, readonly string[]>> = {
  "agents": [
    "agents"
  ],
  "commands": [
    "commands"
  ],
  "md": [
    "md",
    "file"
  ],
  "prompts": [
    "prompts"
  ],
  "rules": [
    "rules"
  ],
  "skills": [
    "skills"
  ]
};

export const SPEC_CLI_COMMANDS: readonly SpecCommandSummary[] = [
  {
    "name": "add-all",
    "aliases": [],
    "description": "Discover and install all configurations from rules repository",
    "supportsJson": true,
    "supportsDryRun": true,
    "mutates": true,
    "subcommands": []
  },
  {
    "name": "agents",
    "aliases": [],
    "description": "Broadcast agents across tools (agy, aider-desk, augment, claude, cline, codebuddy, codewhale, codex, command-code, continue, copilot, copilot-cli, cortex-code, cursor, deepagents, devin, droid, fx, gemini, gitlab-duo, goose, grok-build, junie, kilo, kimi, kiro, letta-code, mimocode, mistral-vibe, musecode, openbitfun, opencode, openhands, qoder, qoder-cn, qwen, rovodev, tabnine, takt, theia, trae, xum, zcode, zero)",
    "supportsJson": false,
    "supportsDryRun": false,
    "mutates": true,
    "subcommands": [
      "add",
      "add-all",
      "list",
      "remove"
    ]
  },
  {
    "name": "check",
    "aliases": [],
    "description": "Check for repository updates used by current config",
    "supportsJson": true,
    "supportsDryRun": false,
    "mutates": false,
    "subcommands": []
  },
  {
    "name": "commands",
    "aliases": [],
    "description": "Broadcast commands across tools (aider-desk, augment, bob, claude, cline, codebuddy, codewhale, command-code, crush, cursor, droid, gemini, gitlab-duo, goose, grok-build, junie, kilo, mimocode, opencode, qoder, qoder-cn, qwen, reasonix, roo, rovodev, tabnine, takt, theia, trae, windsurf, zcode, zoocode)",
    "supportsJson": false,
    "supportsDryRun": false,
    "mutates": true,
    "subcommands": [
      "add",
      "add-all",
      "list",
      "remove"
    ]
  },
  {
    "name": "completion",
    "aliases": [],
    "description": "Output shell completion script",
    "supportsJson": false,
    "supportsDryRun": false,
    "mutates": false,
    "subcommands": [
      "install"
    ]
  },
  {
    "name": "config",
    "aliases": [],
    "description": "Manage repository, profile, and user configuration",
    "supportsJson": false,
    "supportsDryRun": false,
    "mutates": true,
    "subcommands": [
      "profile",
      "repo",
      "user"
    ]
  },
  {
    "name": "doctor",
    "aliases": [],
    "description": "Verify configured entries have healthy symlinks (read-only)",
    "supportsJson": true,
    "supportsDryRun": false,
    "mutates": false,
    "subcommands": []
  },
  {
    "name": "env",
    "aliases": [],
    "description": "Show AIS runtime, config, and repository diagnostics",
    "supportsJson": true,
    "supportsDryRun": false,
    "mutates": false,
    "subcommands": []
  },
  {
    "name": "git",
    "aliases": [],
    "description": "Run git commands in the rules repository",
    "supportsJson": false,
    "supportsDryRun": false,
    "mutates": true,
    "subcommands": []
  },
  {
    "name": "import",
    "aliases": [],
    "description": "Import an existing file/directory to rules repository (auto-detects tool)",
    "supportsJson": true,
    "supportsDryRun": true,
    "mutates": true,
    "subcommands": []
  },
  {
    "name": "init",
    "aliases": [],
    "description": "Initialize an ai-rules-sync repository template (idempotent)",
    "supportsJson": true,
    "supportsDryRun": true,
    "mutates": true,
    "subcommands": []
  },
  {
    "name": "install",
    "aliases": [],
    "description": "Install all entries from config (project scope by default)",
    "supportsJson": true,
    "supportsDryRun": true,
    "mutates": true,
    "subcommands": []
  },
  {
    "name": "list",
    "aliases": [
      "ls"
    ],
    "description": "List all configured rules git repositories",
    "supportsJson": true,
    "supportsDryRun": false,
    "mutates": false,
    "subcommands": []
  },
  {
    "name": "md",
    "aliases": [],
    "description": "Broadcast md across tools (agents-md, aider, amp, bb, claude, codebuddy, codebuff, codewhale, codex, command-code, cortex-code, crush, deepagents, devin, droid, dsh, forgecode, fx, gemini, grok-build, hermes, kilo, kimi, kode, mimocode, musecode, openclaw, opencode, pi, qoder, qoder-cn, qwen, reasonix, replit, roo, rovodev, tabnine, theia, trae, warp, xum, zcode, zed, zero, zoocode)",
    "supportsJson": false,
    "supportsDryRun": false,
    "mutates": true,
    "subcommands": [
      "add",
      "add-all",
      "list",
      "remove"
    ]
  },
  {
    "name": "plugin",
    "aliases": [],
    "description": "Inspect and manage ESM plugins and trust permissions",
    "supportsJson": false,
    "supportsDryRun": false,
    "mutates": true,
    "subcommands": [
      "list",
      "trust",
      "untrust"
    ]
  },
  {
    "name": "prompts",
    "aliases": [],
    "description": "Broadcast prompts across tools (codex, continue, copilot, kiro, mistral-vibe, pi)",
    "supportsJson": false,
    "supportsDryRun": false,
    "mutates": true,
    "subcommands": [
      "add",
      "add-all",
      "list",
      "remove"
    ]
  },
  {
    "name": "rules",
    "aliases": [],
    "description": "Broadcast rules across tools (agy, aiassistant, aider-desk, augment, bob, claude, cline, codebuddy, codex, continue, cursor, gitlab-duo, goose, grok-build, junie, kiro, opencode, openhands, qoder, qoder-cn, qwen, roo, trae, trae-cn, windsurf, zoocode)",
    "supportsJson": false,
    "supportsDryRun": false,
    "mutates": true,
    "subcommands": [
      "add",
      "add-all",
      "list",
      "remove"
    ]
  },
  {
    "name": "schema",
    "aliases": [],
    "description": "Output machine-readable JSON schema for CLI commands and options",
    "supportsJson": true,
    "supportsDryRun": false,
    "mutates": false,
    "subcommands": [
      "config"
    ]
  },
  {
    "name": "search",
    "aliases": [],
    "description": "Search entries available in the rules repository",
    "supportsJson": true,
    "supportsDryRun": false,
    "mutates": false,
    "subcommands": []
  },
  {
    "name": "skill",
    "aliases": [],
    "description": "Output or install the bundled SKILL.md for AI coding agents",
    "supportsJson": true,
    "supportsDryRun": true,
    "mutates": false,
    "subcommands": []
  },
  {
    "name": "skills",
    "aliases": [],
    "description": "Broadcast skills across tools (adal, agy, aiassistant, aider-desk, amp, android-studio, augment, autohand-code, bb, bob, claude, cline, codearts-agent, codebuddy, codewhale, codex, command-code, continue, copilot, copilot-cli, cortex-code, crush, cursor, deepagents, devin, droid, dsh, firebender, forgecode, fx, gemini, gitlab-duo, goose, grok-build, hermes, jcode, junie, kilo, kimchi, kimi, kiro, kode, letta-code, lingma, mcpjam, mimocode, minimax-code, mistral-vibe, musecode, mux, neovate, ona, openbitfun, openclaw, opencode, openhands, pi, pochi, pool, qoder, qoder-cn, qwen, reasonix, replit, roo, rovodev, tabnine, takt, theia, trae, trae-cn, warp, windsurf, workbuddy, xum, zcode, zed, zencoder, zenflow, zero, zoocode)",
    "supportsJson": false,
    "supportsDryRun": false,
    "mutates": true,
    "subcommands": [
      "add",
      "add-all",
      "list",
      "remove"
    ]
  },
  {
    "name": "status",
    "aliases": [],
    "description": "Show repository and configuration status",
    "supportsJson": true,
    "supportsDryRun": false,
    "mutates": false,
    "subcommands": []
  },
  {
    "name": "update",
    "aliases": [],
    "description": "Update repositories used by current config and reinstall entries",
    "supportsJson": true,
    "supportsDryRun": true,
    "mutates": true,
    "subcommands": []
  },
  {
    "name": "use",
    "aliases": [],
    "description": "Configure rules repository (URL or local path)",
    "supportsJson": true,
    "supportsDryRun": true,
    "mutates": true,
    "subcommands": []
  }
];
