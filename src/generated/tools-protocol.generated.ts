// ============================================================================
// AUTO-GENERATED FILE — DO NOT EDIT DIRECTLY.
// Source of truth: spec/*.json
// Regenerate with: npm run spec:gen
// Verify with:     npm run spec:check
// ============================================================================
export type SpecAdapterMode = 'directory' | 'file' | 'hybrid';

export interface SpecAdapterDescriptor {
  readonly name: string;
  readonly tool: string;
  readonly cliName: string;
  readonly subtype: string;
  readonly configPath: readonly string[];
  readonly defaultSourceDir: string;
  readonly targetDir: string;
  readonly userTargetDir?: string;
  readonly mode: SpecAdapterMode;
  readonly fileSuffixes?: readonly string[];
  readonly hybridFileSuffixes?: readonly string[];
}

export interface SpecToolDescriptor {
  readonly tool: string;
  readonly cliName: string;
  readonly displayNameEn: string;
  readonly displayNameZh: string;
  readonly docSlug?: string;
  readonly subtypes: readonly string[];
}

/** CLI group alias -> internal adapter.tool mapping (strictly A-Z). */
export const SPEC_CLI_GROUP_TOOL_MAP: Readonly<Record<string, string>> = {
  "agy": "antigravity-cli",
  "droid": "factorydroid",
  "dsh": "deepseek"
};

/** All supported tools declared in spec/tools.json (strictly A-Z). */
export const SPEC_TOOLS: readonly SpecToolDescriptor[] = [
  {
    "tool": "adal",
    "cliName": "adal",
    "displayNameEn": "AdaL",
    "displayNameZh": "AdaL",
    "subtypes": [
      "skills"
    ]
  },
  {
    "tool": "agents-md",
    "cliName": "agents-md",
    "displayNameEn": "**Universal**",
    "displayNameZh": "**通用**",
    "docSlug": "agents-md",
    "subtypes": [
      "file"
    ]
  },
  {
    "tool": "aiassistant",
    "cliName": "aiassistant",
    "displayNameEn": "JetBrains AI Assistant",
    "displayNameZh": "JetBrains AI Assistant",
    "subtypes": [
      "rules",
      "skills"
    ]
  },
  {
    "tool": "aider",
    "cliName": "aider",
    "displayNameEn": "Aider",
    "displayNameZh": "Aider",
    "subtypes": [
      "md"
    ]
  },
  {
    "tool": "aider-desk",
    "cliName": "aider-desk",
    "displayNameEn": "AiderDesk",
    "displayNameZh": "AiderDesk",
    "subtypes": [
      "agents",
      "commands",
      "rules",
      "skills"
    ]
  },
  {
    "tool": "amp",
    "cliName": "amp",
    "displayNameEn": "Amp",
    "displayNameZh": "Amp",
    "subtypes": [
      "md",
      "skills"
    ]
  },
  {
    "tool": "android-studio",
    "cliName": "android-studio",
    "displayNameEn": "Gemini in Android Studio",
    "displayNameZh": "Android Studio Gemini",
    "subtypes": [
      "skills"
    ]
  },
  {
    "tool": "antigravity-cli",
    "cliName": "agy",
    "displayNameEn": "Antigravity CLI",
    "displayNameZh": "Antigravity CLI",
    "docSlug": "antigravity-cli",
    "subtypes": [
      "agents",
      "rules",
      "skills",
      "workflows"
    ]
  },
  {
    "tool": "augment",
    "cliName": "augment",
    "displayNameEn": "Augment Code",
    "displayNameZh": "Augment Code",
    "subtypes": [
      "agents",
      "commands",
      "rules",
      "skills"
    ]
  },
  {
    "tool": "autohand-code",
    "cliName": "autohand-code",
    "displayNameEn": "Autohand Code CLI",
    "displayNameZh": "Autohand Code CLI",
    "subtypes": [
      "skills"
    ]
  },
  {
    "tool": "bb",
    "cliName": "bb",
    "displayNameEn": "bb",
    "displayNameZh": "bb",
    "subtypes": [
      "md",
      "skills"
    ]
  },
  {
    "tool": "bob",
    "cliName": "bob",
    "displayNameEn": "IBM Bob",
    "displayNameZh": "IBM Bob",
    "subtypes": [
      "commands",
      "rules",
      "skills"
    ]
  },
  {
    "tool": "claude",
    "cliName": "claude",
    "displayNameEn": "Claude Code",
    "displayNameZh": "Claude Code",
    "docSlug": "claude",
    "subtypes": [
      "agents",
      "commands",
      "md",
      "rules",
      "skills",
      "workflows"
    ]
  },
  {
    "tool": "cline",
    "cliName": "cline",
    "displayNameEn": "Cline",
    "displayNameZh": "Cline",
    "docSlug": "cline",
    "subtypes": [
      "agents",
      "commands",
      "rules",
      "skills"
    ]
  },
  {
    "tool": "codearts-agent",
    "cliName": "codearts-agent",
    "displayNameEn": "CodeArts Agent",
    "displayNameZh": "CodeArts Agent",
    "subtypes": [
      "skills"
    ]
  },
  {
    "tool": "codebuddy",
    "cliName": "codebuddy",
    "displayNameEn": "CodeBuddy",
    "displayNameZh": "CodeBuddy",
    "docSlug": "codebuddy",
    "subtypes": [
      "agents",
      "commands",
      "md",
      "rules",
      "skills",
      "workflows"
    ]
  },
  {
    "tool": "codebuff",
    "cliName": "codebuff",
    "displayNameEn": "Codebuff",
    "displayNameZh": "Codebuff",
    "subtypes": [
      "md"
    ]
  },
  {
    "tool": "codewhale",
    "cliName": "codewhale",
    "displayNameEn": "Codewhale",
    "displayNameZh": "Codewhale",
    "subtypes": [
      "agents",
      "commands",
      "md",
      "skills"
    ]
  },
  {
    "tool": "codex",
    "cliName": "codex",
    "displayNameEn": "OpenAI Codex",
    "displayNameZh": "OpenAI Codex",
    "docSlug": "codex",
    "subtypes": [
      "agents",
      "md",
      "prompts",
      "rules",
      "skills"
    ]
  },
  {
    "tool": "command-code",
    "cliName": "command-code",
    "displayNameEn": "Command Code",
    "displayNameZh": "Command Code",
    "subtypes": [
      "agents",
      "commands",
      "md",
      "skills"
    ]
  },
  {
    "tool": "continue",
    "cliName": "continue",
    "displayNameEn": "Continue",
    "displayNameZh": "Continue",
    "subtypes": [
      "agents",
      "prompts",
      "rules",
      "skills"
    ]
  },
  {
    "tool": "copilot",
    "cliName": "copilot",
    "displayNameEn": "GitHub Copilot",
    "displayNameZh": "GitHub Copilot",
    "docSlug": "copilot",
    "subtypes": [
      "agents",
      "instructions",
      "prompts",
      "skills"
    ]
  },
  {
    "tool": "copilot-cli",
    "cliName": "copilot-cli",
    "displayNameEn": "GitHub Copilot CLI",
    "displayNameZh": "GitHub Copilot CLI",
    "subtypes": [
      "agents",
      "skills"
    ]
  },
  {
    "tool": "cortex-code",
    "cliName": "cortex-code",
    "displayNameEn": "Snowflake Cortex Code",
    "displayNameZh": "Snowflake Cortex Code",
    "subtypes": [
      "agents",
      "md",
      "skills"
    ]
  },
  {
    "tool": "crush",
    "cliName": "crush",
    "displayNameEn": "Crush",
    "displayNameZh": "Crush",
    "subtypes": [
      "commands",
      "md",
      "skills"
    ]
  },
  {
    "tool": "cursor",
    "cliName": "cursor",
    "displayNameEn": "Cursor",
    "displayNameZh": "Cursor",
    "docSlug": "cursor",
    "subtypes": [
      "agents",
      "commands",
      "rules",
      "skills"
    ]
  },
  {
    "tool": "deepagents",
    "cliName": "deepagents",
    "displayNameEn": "Deep Agents",
    "displayNameZh": "Deep Agents",
    "subtypes": [
      "agents",
      "md",
      "skills"
    ]
  },
  {
    "tool": "deepseek",
    "cliName": "dsh",
    "displayNameEn": "DeepSeek Harness (dsh)",
    "displayNameZh": "DeepSeek Harness (dsh)",
    "docSlug": "deepseek",
    "subtypes": [
      "md",
      "skills"
    ]
  },
  {
    "tool": "devin",
    "cliName": "devin",
    "displayNameEn": "Devin",
    "displayNameZh": "Devin",
    "subtypes": [
      "agents",
      "md",
      "skills"
    ]
  },
  {
    "tool": "factorydroid",
    "cliName": "droid",
    "displayNameEn": "Factory Droid",
    "displayNameZh": "Factory Droid",
    "subtypes": [
      "agents",
      "commands",
      "md",
      "skills"
    ]
  },
  {
    "tool": "firebender",
    "cliName": "firebender",
    "displayNameEn": "Firebender",
    "displayNameZh": "Firebender",
    "subtypes": [
      "skills"
    ]
  },
  {
    "tool": "forgecode",
    "cliName": "forgecode",
    "displayNameEn": "ForgeCode",
    "displayNameZh": "ForgeCode",
    "subtypes": [
      "md",
      "skills"
    ]
  },
  {
    "tool": "fx",
    "cliName": "fx",
    "displayNameEn": "fx",
    "displayNameZh": "fx",
    "subtypes": [
      "agents",
      "md",
      "skills"
    ]
  },
  {
    "tool": "gemini",
    "cliName": "gemini",
    "displayNameEn": "Gemini CLI",
    "displayNameZh": "Gemini CLI",
    "docSlug": "gemini",
    "subtypes": [
      "agents",
      "commands",
      "md",
      "skills"
    ]
  },
  {
    "tool": "gitlab-duo",
    "cliName": "gitlab-duo",
    "displayNameEn": "GitLab Duo CLI",
    "displayNameZh": "GitLab Duo CLI",
    "subtypes": [
      "agents",
      "commands",
      "rules",
      "skills"
    ]
  },
  {
    "tool": "goose",
    "cliName": "goose",
    "displayNameEn": "Goose",
    "displayNameZh": "Goose",
    "docSlug": "goose",
    "subtypes": [
      "agents",
      "commands",
      "rules",
      "skills"
    ]
  },
  {
    "tool": "grok-build",
    "cliName": "grok-build",
    "displayNameEn": "Grok Build",
    "displayNameZh": "Grok Build",
    "subtypes": [
      "agents",
      "commands",
      "md",
      "rules",
      "skills"
    ]
  },
  {
    "tool": "hermes",
    "cliName": "hermes",
    "displayNameEn": "Hermes Agent",
    "displayNameZh": "Hermes Agent",
    "subtypes": [
      "md",
      "skills"
    ]
  },
  {
    "tool": "jcode",
    "cliName": "jcode",
    "displayNameEn": "jcode",
    "displayNameZh": "jcode",
    "subtypes": [
      "skills"
    ]
  },
  {
    "tool": "junie",
    "cliName": "junie",
    "displayNameEn": "JetBrains Junie",
    "displayNameZh": "JetBrains Junie",
    "subtypes": [
      "agents",
      "commands",
      "rules",
      "skills"
    ]
  },
  {
    "tool": "kilo",
    "cliName": "kilo",
    "displayNameEn": "Kilo Code",
    "displayNameZh": "Kilo Code",
    "subtypes": [
      "agents",
      "commands",
      "md",
      "skills"
    ]
  },
  {
    "tool": "kimchi",
    "cliName": "kimchi",
    "displayNameEn": "Kimchi",
    "displayNameZh": "Kimchi",
    "subtypes": [
      "skills"
    ]
  },
  {
    "tool": "kimi",
    "cliName": "kimi",
    "displayNameEn": "Kimi Code CLI",
    "displayNameZh": "Kimi Code CLI",
    "docSlug": "kimi",
    "subtypes": [
      "agents",
      "md",
      "skills"
    ]
  },
  {
    "tool": "kiro",
    "cliName": "kiro",
    "displayNameEn": "Kiro",
    "displayNameZh": "Kiro",
    "docSlug": "kiro",
    "subtypes": [
      "agents",
      "prompts",
      "rules",
      "skills"
    ]
  },
  {
    "tool": "kode",
    "cliName": "kode",
    "displayNameEn": "Kode",
    "displayNameZh": "Kode",
    "subtypes": [
      "md",
      "skills"
    ]
  },
  {
    "tool": "letta-code",
    "cliName": "letta-code",
    "displayNameEn": "Letta Code",
    "displayNameZh": "Letta Code",
    "subtypes": [
      "agents",
      "skills"
    ]
  },
  {
    "tool": "lingma",
    "cliName": "lingma",
    "displayNameEn": "Lingma",
    "displayNameZh": "Lingma",
    "subtypes": [
      "skills"
    ]
  },
  {
    "tool": "mcpjam",
    "cliName": "mcpjam",
    "displayNameEn": "MCPJam",
    "displayNameZh": "MCPJam",
    "subtypes": [
      "skills"
    ]
  },
  {
    "tool": "mimocode",
    "cliName": "mimocode",
    "displayNameEn": "MiMo Code",
    "displayNameZh": "MiMo Code",
    "subtypes": [
      "agents",
      "commands",
      "md",
      "skills"
    ]
  },
  {
    "tool": "minimax-code",
    "cliName": "minimax-code",
    "displayNameEn": "MiniMax Code",
    "displayNameZh": "MiniMax Code",
    "subtypes": [
      "skills"
    ]
  },
  {
    "tool": "mistral-vibe",
    "cliName": "mistral-vibe",
    "displayNameEn": "Mistral Vibe",
    "displayNameZh": "Mistral Vibe",
    "docSlug": "mistral-vibe",
    "subtypes": [
      "agents",
      "prompts",
      "skills"
    ]
  },
  {
    "tool": "musecode",
    "cliName": "musecode",
    "displayNameEn": "Meta Muse Code",
    "displayNameZh": "Meta Muse Code",
    "subtypes": [
      "agents",
      "md",
      "skills"
    ]
  },
  {
    "tool": "mux",
    "cliName": "mux",
    "displayNameEn": "Mux",
    "displayNameZh": "Mux",
    "subtypes": [
      "skills"
    ]
  },
  {
    "tool": "neovate",
    "cliName": "neovate",
    "displayNameEn": "Neovate",
    "displayNameZh": "Neovate",
    "subtypes": [
      "skills"
    ]
  },
  {
    "tool": "ona",
    "cliName": "ona",
    "displayNameEn": "Ona",
    "displayNameZh": "Ona",
    "subtypes": [
      "skills"
    ]
  },
  {
    "tool": "openbitfun",
    "cliName": "openbitfun",
    "displayNameEn": "OpenBitFun",
    "displayNameZh": "OpenBitFun",
    "subtypes": [
      "agents",
      "skills"
    ]
  },
  {
    "tool": "openclaw",
    "cliName": "openclaw",
    "displayNameEn": "OpenClaw",
    "displayNameZh": "OpenClaw",
    "subtypes": [
      "md",
      "skills"
    ]
  },
  {
    "tool": "opencode",
    "cliName": "opencode",
    "displayNameEn": "OpenCode",
    "displayNameZh": "OpenCode",
    "docSlug": "opencode",
    "subtypes": [
      "agents",
      "commands",
      "md",
      "rules",
      "skills",
      "tools"
    ]
  },
  {
    "tool": "openhands",
    "cliName": "openhands",
    "displayNameEn": "OpenHands",
    "displayNameZh": "OpenHands",
    "subtypes": [
      "agents",
      "rules",
      "skills"
    ]
  },
  {
    "tool": "pi",
    "cliName": "pi",
    "displayNameEn": "Pi Coding Agent",
    "displayNameZh": "Pi Coding Agent",
    "docSlug": "pi",
    "subtypes": [
      "md",
      "prompts",
      "skills"
    ]
  },
  {
    "tool": "pochi",
    "cliName": "pochi",
    "displayNameEn": "Pochi",
    "displayNameZh": "Pochi",
    "subtypes": [
      "skills"
    ]
  },
  {
    "tool": "pool",
    "cliName": "pool",
    "displayNameEn": "Poolside Pool",
    "displayNameZh": "Poolside Pool",
    "subtypes": [
      "skills"
    ]
  },
  {
    "tool": "qoder",
    "cliName": "qoder",
    "displayNameEn": "Qoder",
    "displayNameZh": "Qoder",
    "docSlug": "qoder",
    "subtypes": [
      "agents",
      "commands",
      "md",
      "rules",
      "skills"
    ]
  },
  {
    "tool": "qoder-cn",
    "cliName": "qoder-cn",
    "displayNameEn": "Qoder CN",
    "displayNameZh": "Qoder CN",
    "subtypes": [
      "agents",
      "commands",
      "md",
      "rules",
      "skills"
    ]
  },
  {
    "tool": "qwen",
    "cliName": "qwen",
    "displayNameEn": "Qwen Code",
    "displayNameZh": "Qwen Code",
    "docSlug": "qwen",
    "subtypes": [
      "agents",
      "commands",
      "md",
      "rules",
      "skills",
      "workflows"
    ]
  },
  {
    "tool": "reasonix",
    "cliName": "reasonix",
    "displayNameEn": "Reasonix",
    "displayNameZh": "Reasonix",
    "subtypes": [
      "commands",
      "md",
      "skills"
    ]
  },
  {
    "tool": "replit",
    "cliName": "replit",
    "displayNameEn": "Replit",
    "displayNameZh": "Replit",
    "subtypes": [
      "md",
      "skills"
    ]
  },
  {
    "tool": "roo",
    "cliName": "roo",
    "displayNameEn": "Roo Code",
    "displayNameZh": "Roo Code",
    "docSlug": "roo",
    "subtypes": [
      "commands",
      "md",
      "rules",
      "skills"
    ]
  },
  {
    "tool": "rovodev",
    "cliName": "rovodev",
    "displayNameEn": "Rovo Dev CLI (Atlassian)",
    "displayNameZh": "Rovo Dev CLI (Atlassian)",
    "subtypes": [
      "agents",
      "commands",
      "md",
      "skills"
    ]
  },
  {
    "tool": "tabnine",
    "cliName": "tabnine",
    "displayNameEn": "Tabnine CLI",
    "displayNameZh": "Tabnine CLI",
    "subtypes": [
      "agents",
      "commands",
      "md",
      "skills"
    ]
  },
  {
    "tool": "takt",
    "cliName": "takt",
    "displayNameEn": "Takt",
    "displayNameZh": "Takt",
    "subtypes": [
      "agents",
      "commands",
      "skills"
    ]
  },
  {
    "tool": "theia",
    "cliName": "theia",
    "displayNameEn": "Theia AI",
    "displayNameZh": "Theia AI",
    "subtypes": [
      "agents",
      "commands",
      "md",
      "skills"
    ]
  },
  {
    "tool": "trae",
    "cliName": "trae",
    "displayNameEn": "Trae",
    "displayNameZh": "Trae",
    "docSlug": "trae",
    "subtypes": [
      "agents",
      "commands",
      "md",
      "rules",
      "skills"
    ]
  },
  {
    "tool": "trae-cn",
    "cliName": "trae-cn",
    "displayNameEn": "Trae CN",
    "displayNameZh": "Trae CN",
    "subtypes": [
      "rules",
      "skills"
    ]
  },
  {
    "tool": "warp",
    "cliName": "warp",
    "displayNameEn": "Warp",
    "displayNameZh": "Warp",
    "docSlug": "warp",
    "subtypes": [
      "md",
      "skills"
    ]
  },
  {
    "tool": "windsurf",
    "cliName": "windsurf",
    "displayNameEn": "Windsurf",
    "displayNameZh": "Windsurf",
    "docSlug": "windsurf",
    "subtypes": [
      "commands",
      "rules",
      "skills"
    ]
  },
  {
    "tool": "workbuddy",
    "cliName": "workbuddy",
    "displayNameEn": "WorkBuddy",
    "displayNameZh": "WorkBuddy",
    "subtypes": [
      "skills"
    ]
  },
  {
    "tool": "xum",
    "cliName": "xum",
    "displayNameEn": "Xum",
    "displayNameZh": "Xum",
    "subtypes": [
      "agents",
      "md",
      "skills"
    ]
  },
  {
    "tool": "zcode",
    "cliName": "zcode",
    "displayNameEn": "ZCode",
    "displayNameZh": "ZCode",
    "subtypes": [
      "agents",
      "commands",
      "md",
      "skills",
      "workflows"
    ]
  },
  {
    "tool": "zed",
    "cliName": "zed",
    "displayNameEn": "Zed",
    "displayNameZh": "Zed",
    "subtypes": [
      "md",
      "skills"
    ]
  },
  {
    "tool": "zencoder",
    "cliName": "zencoder",
    "displayNameEn": "Zencoder",
    "displayNameZh": "Zencoder",
    "subtypes": [
      "skills"
    ]
  },
  {
    "tool": "zenflow",
    "cliName": "zenflow",
    "displayNameEn": "Zenflow",
    "displayNameZh": "Zenflow",
    "subtypes": [
      "skills"
    ]
  },
  {
    "tool": "zero",
    "cliName": "zero",
    "displayNameEn": "Zero",
    "displayNameZh": "Zero",
    "subtypes": [
      "agents",
      "md",
      "skills"
    ]
  },
  {
    "tool": "zoocode",
    "cliName": "zoocode",
    "displayNameEn": "Zoo Code",
    "displayNameZh": "Zoo Code",
    "subtypes": [
      "commands",
      "md",
      "rules",
      "skills"
    ]
  }
];

/** All adapter descriptors declared in spec/tools.json (strictly A-Z by tool, then subtype). */
export const SPEC_ADAPTERS: readonly SpecAdapterDescriptor[] = [
  {
    "name": "adal-skills",
    "tool": "adal",
    "cliName": "adal",
    "subtype": "skills",
    "configPath": [
      "adal",
      "skills"
    ],
    "defaultSourceDir": ".adal/skills",
    "targetDir": ".adal/skills",
    "userTargetDir": ".adal/skills",
    "mode": "directory"
  },
  {
    "name": "agents-md-file",
    "tool": "agents-md",
    "cliName": "agents-md",
    "subtype": "file",
    "configPath": [
      "agentsMd",
      "file"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "aiassistant-rules",
    "tool": "aiassistant",
    "cliName": "aiassistant",
    "subtype": "rules",
    "configPath": [
      "aiassistant",
      "rules"
    ],
    "defaultSourceDir": ".aiassistant/rules",
    "targetDir": ".aiassistant/rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "aiassistant-skills",
    "tool": "aiassistant",
    "cliName": "aiassistant",
    "subtype": "skills",
    "configPath": [
      "aiassistant",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".agents/skills",
    "mode": "directory"
  },
  {
    "name": "aider-md",
    "tool": "aider",
    "cliName": "aider",
    "subtype": "md",
    "configPath": [
      "aider",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "aider-desk-agents",
    "tool": "aider-desk",
    "cliName": "aider-desk",
    "subtype": "agents",
    "configPath": [
      "aider-desk",
      "agents"
    ],
    "defaultSourceDir": ".aider-desk/agents",
    "targetDir": ".aider-desk/agents",
    "userTargetDir": ".aider-desk/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "aider-desk-commands",
    "tool": "aider-desk",
    "cliName": "aider-desk",
    "subtype": "commands",
    "configPath": [
      "aider-desk",
      "commands"
    ],
    "defaultSourceDir": ".aider-desk/commands",
    "targetDir": ".aider-desk/commands",
    "userTargetDir": ".aider-desk/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "aider-desk-rules",
    "tool": "aider-desk",
    "cliName": "aider-desk",
    "subtype": "rules",
    "configPath": [
      "aider-desk",
      "rules"
    ],
    "defaultSourceDir": ".aider-desk/rules",
    "targetDir": ".aider-desk/rules",
    "userTargetDir": ".aider-desk/rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "aider-desk-skills",
    "tool": "aider-desk",
    "cliName": "aider-desk",
    "subtype": "skills",
    "configPath": [
      "aider-desk",
      "skills"
    ],
    "defaultSourceDir": ".aider-desk/skills",
    "targetDir": ".aider-desk/skills",
    "userTargetDir": ".aider-desk/skills",
    "mode": "directory"
  },
  {
    "name": "amp-md",
    "tool": "amp",
    "cliName": "amp",
    "subtype": "md",
    "configPath": [
      "amp",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".config/amp",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "amp-skills",
    "tool": "amp",
    "cliName": "amp",
    "subtype": "skills",
    "configPath": [
      "amp",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".config/agents/skills",
    "mode": "directory"
  },
  {
    "name": "android-studio-skills",
    "tool": "android-studio",
    "cliName": "android-studio",
    "subtype": "skills",
    "configPath": [
      "android-studio",
      "skills"
    ],
    "defaultSourceDir": ".android-studio/skills",
    "targetDir": ".android-studio/skills",
    "userTargetDir": ".android-studio/skills",
    "mode": "directory"
  },
  {
    "name": "antigravity-cli-agents",
    "tool": "antigravity-cli",
    "cliName": "agy",
    "subtype": "agents",
    "configPath": [
      "antigravity-cli",
      "agents"
    ],
    "defaultSourceDir": ".agents/agents",
    "targetDir": ".agents/agents",
    "userTargetDir": ".gemini/config/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "antigravity-cli-rules",
    "tool": "antigravity-cli",
    "cliName": "agy",
    "subtype": "rules",
    "configPath": [
      "antigravity-cli",
      "rules"
    ],
    "defaultSourceDir": ".agents/rules",
    "targetDir": ".agents/rules",
    "userTargetDir": ".gemini/config/rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "antigravity-cli-skills",
    "tool": "antigravity-cli",
    "cliName": "agy",
    "subtype": "skills",
    "configPath": [
      "antigravity-cli",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".gemini/config/skills",
    "mode": "directory"
  },
  {
    "name": "antigravity-cli-workflows",
    "tool": "antigravity-cli",
    "cliName": "agy",
    "subtype": "workflows",
    "configPath": [
      "antigravity-cli",
      "workflows"
    ],
    "defaultSourceDir": ".agents/workflows",
    "targetDir": ".agents/workflows",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "augment-agents",
    "tool": "augment",
    "cliName": "augment",
    "subtype": "agents",
    "configPath": [
      "augment",
      "agents"
    ],
    "defaultSourceDir": ".augment/agents",
    "targetDir": ".augment/agents",
    "userTargetDir": ".augment/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "augment-commands",
    "tool": "augment",
    "cliName": "augment",
    "subtype": "commands",
    "configPath": [
      "augment",
      "commands"
    ],
    "defaultSourceDir": ".augment/commands",
    "targetDir": ".augment/commands",
    "userTargetDir": ".augment/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "augment-rules",
    "tool": "augment",
    "cliName": "augment",
    "subtype": "rules",
    "configPath": [
      "augment",
      "rules"
    ],
    "defaultSourceDir": ".augment/rules",
    "targetDir": ".augment/rules",
    "userTargetDir": ".augment/rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "augment-skills",
    "tool": "augment",
    "cliName": "augment",
    "subtype": "skills",
    "configPath": [
      "augment",
      "skills"
    ],
    "defaultSourceDir": ".augment/skills",
    "targetDir": ".augment/skills",
    "userTargetDir": ".augment/skills",
    "mode": "directory"
  },
  {
    "name": "autohand-code-skills",
    "tool": "autohand-code",
    "cliName": "autohand-code",
    "subtype": "skills",
    "configPath": [
      "autohand-code",
      "skills"
    ],
    "defaultSourceDir": ".autohand/skills",
    "targetDir": ".autohand/skills",
    "userTargetDir": ".autohand/skills",
    "mode": "directory"
  },
  {
    "name": "bb-md",
    "tool": "bb",
    "cliName": "bb",
    "subtype": "md",
    "configPath": [
      "bb",
      "md"
    ],
    "defaultSourceDir": ".bb",
    "targetDir": ".bb",
    "userTargetDir": ".bb",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "bb-skills",
    "tool": "bb",
    "cliName": "bb",
    "subtype": "skills",
    "configPath": [
      "bb",
      "skills"
    ],
    "defaultSourceDir": ".bb/skills",
    "targetDir": ".bb/skills",
    "userTargetDir": ".bb/skills",
    "mode": "directory"
  },
  {
    "name": "bob-commands",
    "tool": "bob",
    "cliName": "bob",
    "subtype": "commands",
    "configPath": [
      "bob",
      "commands"
    ],
    "defaultSourceDir": ".bob/commands",
    "targetDir": ".bob/commands",
    "userTargetDir": ".bob/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "bob-rules",
    "tool": "bob",
    "cliName": "bob",
    "subtype": "rules",
    "configPath": [
      "bob",
      "rules"
    ],
    "defaultSourceDir": ".bob/rules",
    "targetDir": ".bob/rules",
    "userTargetDir": ".bob/rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "bob-skills",
    "tool": "bob",
    "cliName": "bob",
    "subtype": "skills",
    "configPath": [
      "bob",
      "skills"
    ],
    "defaultSourceDir": ".bob/skills",
    "targetDir": ".bob/skills",
    "userTargetDir": ".bob/skills",
    "mode": "directory"
  },
  {
    "name": "claude-agents",
    "tool": "claude",
    "cliName": "claude",
    "subtype": "agents",
    "configPath": [
      "claude",
      "agents"
    ],
    "defaultSourceDir": ".claude/agents",
    "targetDir": ".claude/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "claude-commands",
    "tool": "claude",
    "cliName": "claude",
    "subtype": "commands",
    "configPath": [
      "claude",
      "commands"
    ],
    "defaultSourceDir": ".claude/commands",
    "targetDir": ".claude/commands",
    "userTargetDir": ".claude/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "claude-md",
    "tool": "claude",
    "cliName": "claude",
    "subtype": "md",
    "configPath": [
      "claude",
      "md"
    ],
    "defaultSourceDir": ".claude",
    "targetDir": ".claude",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "claude-rules",
    "tool": "claude",
    "cliName": "claude",
    "subtype": "rules",
    "configPath": [
      "claude",
      "rules"
    ],
    "defaultSourceDir": ".claude/rules",
    "targetDir": ".claude/rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "claude-skills",
    "tool": "claude",
    "cliName": "claude",
    "subtype": "skills",
    "configPath": [
      "claude",
      "skills"
    ],
    "defaultSourceDir": ".claude/skills",
    "targetDir": ".claude/skills",
    "mode": "directory"
  },
  {
    "name": "claude-workflows",
    "tool": "claude",
    "cliName": "claude",
    "subtype": "workflows",
    "configPath": [
      "claude",
      "workflows"
    ],
    "defaultSourceDir": ".claude/workflows",
    "targetDir": ".claude/workflows",
    "userTargetDir": ".claude/workflows",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "cline-agents",
    "tool": "cline",
    "cliName": "cline",
    "subtype": "agents",
    "configPath": [
      "cline",
      "agents"
    ],
    "defaultSourceDir": ".cline/agents",
    "targetDir": ".cline/agents",
    "mode": "file",
    "fileSuffixes": [
      ".yaml",
      ".yml"
    ]
  },
  {
    "name": "cline-commands",
    "tool": "cline",
    "cliName": "cline",
    "subtype": "commands",
    "configPath": [
      "cline",
      "commands"
    ],
    "defaultSourceDir": ".clinerules/workflows",
    "targetDir": ".clinerules/workflows",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "cline-rules",
    "tool": "cline",
    "cliName": "cline",
    "subtype": "rules",
    "configPath": [
      "cline",
      "rules"
    ],
    "defaultSourceDir": ".clinerules",
    "targetDir": ".clinerules",
    "mode": "file",
    "fileSuffixes": [
      ".md",
      ".txt"
    ]
  },
  {
    "name": "cline-skills",
    "tool": "cline",
    "cliName": "cline",
    "subtype": "skills",
    "configPath": [
      "cline",
      "skills"
    ],
    "defaultSourceDir": ".cline/skills",
    "targetDir": ".cline/skills",
    "mode": "directory"
  },
  {
    "name": "codearts-agent-skills",
    "tool": "codearts-agent",
    "cliName": "codearts-agent",
    "subtype": "skills",
    "configPath": [
      "codearts-agent",
      "skills"
    ],
    "defaultSourceDir": ".codeartsdoer/skills",
    "targetDir": ".codeartsdoer/skills",
    "userTargetDir": ".codeartsdoer/skills",
    "mode": "directory"
  },
  {
    "name": "codebuddy-agents",
    "tool": "codebuddy",
    "cliName": "codebuddy",
    "subtype": "agents",
    "configPath": [
      "codebuddy",
      "agents"
    ],
    "defaultSourceDir": ".codebuddy/agents",
    "targetDir": ".codebuddy/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "codebuddy-commands",
    "tool": "codebuddy",
    "cliName": "codebuddy",
    "subtype": "commands",
    "configPath": [
      "codebuddy",
      "commands"
    ],
    "defaultSourceDir": ".codebuddy/commands",
    "targetDir": ".codebuddy/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "codebuddy-md",
    "tool": "codebuddy",
    "cliName": "codebuddy",
    "subtype": "md",
    "configPath": [
      "codebuddy",
      "md"
    ],
    "defaultSourceDir": ".codebuddy",
    "targetDir": ".codebuddy",
    "userTargetDir": ".codebuddy",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "codebuddy-rules",
    "tool": "codebuddy",
    "cliName": "codebuddy",
    "subtype": "rules",
    "configPath": [
      "codebuddy",
      "rules"
    ],
    "defaultSourceDir": ".codebuddy/rules",
    "targetDir": ".codebuddy/rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "codebuddy-skills",
    "tool": "codebuddy",
    "cliName": "codebuddy",
    "subtype": "skills",
    "configPath": [
      "codebuddy",
      "skills"
    ],
    "defaultSourceDir": ".codebuddy/skills",
    "targetDir": ".codebuddy/skills",
    "mode": "directory"
  },
  {
    "name": "codebuddy-workflows",
    "tool": "codebuddy",
    "cliName": "codebuddy",
    "subtype": "workflows",
    "configPath": [
      "codebuddy",
      "workflows"
    ],
    "defaultSourceDir": ".codebuddy/workflows",
    "targetDir": ".codebuddy/workflows",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "codebuff-md",
    "tool": "codebuff",
    "cliName": "codebuff",
    "subtype": "md",
    "configPath": [
      "codebuff",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "codewhale-agents",
    "tool": "codewhale",
    "cliName": "codewhale",
    "subtype": "agents",
    "configPath": [
      "codewhale",
      "agents"
    ],
    "defaultSourceDir": ".codewhale/agents",
    "targetDir": ".codewhale/agents",
    "userTargetDir": ".codewhale/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "codewhale-commands",
    "tool": "codewhale",
    "cliName": "codewhale",
    "subtype": "commands",
    "configPath": [
      "codewhale",
      "commands"
    ],
    "defaultSourceDir": ".codewhale/commands",
    "targetDir": ".codewhale/commands",
    "userTargetDir": ".codewhale/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "codewhale-md",
    "tool": "codewhale",
    "cliName": "codewhale",
    "subtype": "md",
    "configPath": [
      "codewhale",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".codewhale",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "codewhale-skills",
    "tool": "codewhale",
    "cliName": "codewhale",
    "subtype": "skills",
    "configPath": [
      "codewhale",
      "skills"
    ],
    "defaultSourceDir": ".codewhale/skills",
    "targetDir": ".codewhale/skills",
    "userTargetDir": ".codewhale/skills",
    "mode": "directory"
  },
  {
    "name": "codex-agents",
    "tool": "codex",
    "cliName": "codex",
    "subtype": "agents",
    "configPath": [
      "codex",
      "agents"
    ],
    "defaultSourceDir": ".codex/agents",
    "targetDir": ".codex/agents",
    "mode": "file",
    "fileSuffixes": [
      ".toml"
    ]
  },
  {
    "name": "codex-md",
    "tool": "codex",
    "cliName": "codex",
    "subtype": "md",
    "configPath": [
      "codex",
      "md"
    ],
    "defaultSourceDir": ".codex",
    "targetDir": ".codex",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "codex-prompts",
    "tool": "codex",
    "cliName": "codex",
    "subtype": "prompts",
    "configPath": [
      "codex",
      "prompts"
    ],
    "defaultSourceDir": ".codex/prompts",
    "targetDir": ".codex/prompts",
    "userTargetDir": ".codex/prompts",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "codex-rules",
    "tool": "codex",
    "cliName": "codex",
    "subtype": "rules",
    "configPath": [
      "codex",
      "rules"
    ],
    "defaultSourceDir": ".codex/rules",
    "targetDir": ".codex/rules",
    "mode": "file",
    "fileSuffixes": [
      ".rules"
    ]
  },
  {
    "name": "codex-skills",
    "tool": "codex",
    "cliName": "codex",
    "subtype": "skills",
    "configPath": [
      "codex",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "mode": "directory"
  },
  {
    "name": "command-code-agents",
    "tool": "command-code",
    "cliName": "command-code",
    "subtype": "agents",
    "configPath": [
      "command-code",
      "agents"
    ],
    "defaultSourceDir": ".commandcode/agents",
    "targetDir": ".commandcode/agents",
    "userTargetDir": ".commandcode/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "command-code-commands",
    "tool": "command-code",
    "cliName": "command-code",
    "subtype": "commands",
    "configPath": [
      "command-code",
      "commands"
    ],
    "defaultSourceDir": ".commandcode/commands",
    "targetDir": ".commandcode/commands",
    "userTargetDir": ".commandcode/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "command-code-md",
    "tool": "command-code",
    "cliName": "command-code",
    "subtype": "md",
    "configPath": [
      "command-code",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".commandcode",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "command-code-skills",
    "tool": "command-code",
    "cliName": "command-code",
    "subtype": "skills",
    "configPath": [
      "command-code",
      "skills"
    ],
    "defaultSourceDir": ".commandcode/skills",
    "targetDir": ".commandcode/skills",
    "userTargetDir": ".commandcode/skills",
    "mode": "directory"
  },
  {
    "name": "continue-agents",
    "tool": "continue",
    "cliName": "continue",
    "subtype": "agents",
    "configPath": [
      "continue",
      "agents"
    ],
    "defaultSourceDir": ".continue/agents",
    "targetDir": ".continue/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "continue-prompts",
    "tool": "continue",
    "cliName": "continue",
    "subtype": "prompts",
    "configPath": [
      "continue",
      "prompts"
    ],
    "defaultSourceDir": ".continue/prompts",
    "targetDir": ".continue/prompts",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "continue-rules",
    "tool": "continue",
    "cliName": "continue",
    "subtype": "rules",
    "configPath": [
      "continue",
      "rules"
    ],
    "defaultSourceDir": ".continue/rules",
    "targetDir": ".continue/rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "continue-skills",
    "tool": "continue",
    "cliName": "continue",
    "subtype": "skills",
    "configPath": [
      "continue",
      "skills"
    ],
    "defaultSourceDir": ".continue/skills",
    "targetDir": ".continue/skills",
    "mode": "directory"
  },
  {
    "name": "copilot-agents",
    "tool": "copilot",
    "cliName": "copilot",
    "subtype": "agents",
    "configPath": [
      "copilot",
      "agents"
    ],
    "defaultSourceDir": ".github/agents",
    "targetDir": ".github/agents",
    "mode": "file",
    "fileSuffixes": [
      ".agent.md",
      ".md"
    ]
  },
  {
    "name": "copilot-instructions",
    "tool": "copilot",
    "cliName": "copilot",
    "subtype": "instructions",
    "configPath": [
      "copilot",
      "instructions"
    ],
    "defaultSourceDir": ".github/instructions",
    "targetDir": ".github/instructions",
    "mode": "file",
    "fileSuffixes": [
      ".instructions.md",
      ".md"
    ]
  },
  {
    "name": "copilot-prompts",
    "tool": "copilot",
    "cliName": "copilot",
    "subtype": "prompts",
    "configPath": [
      "copilot",
      "prompts"
    ],
    "defaultSourceDir": ".github/prompts",
    "targetDir": ".github/prompts",
    "mode": "file",
    "fileSuffixes": [
      ".prompt.md",
      ".md"
    ]
  },
  {
    "name": "copilot-skills",
    "tool": "copilot",
    "cliName": "copilot",
    "subtype": "skills",
    "configPath": [
      "copilot",
      "skills"
    ],
    "defaultSourceDir": ".github/skills",
    "targetDir": ".github/skills",
    "mode": "directory"
  },
  {
    "name": "copilot-cli-agents",
    "tool": "copilot-cli",
    "cliName": "copilot-cli",
    "subtype": "agents",
    "configPath": [
      "copilot-cli",
      "agents"
    ],
    "defaultSourceDir": ".github/agents",
    "targetDir": ".github/agents",
    "userTargetDir": ".copilot/agents",
    "mode": "file",
    "fileSuffixes": [
      ".agent.md",
      ".md"
    ]
  },
  {
    "name": "copilot-cli-skills",
    "tool": "copilot-cli",
    "cliName": "copilot-cli",
    "subtype": "skills",
    "configPath": [
      "copilot-cli",
      "skills"
    ],
    "defaultSourceDir": ".github/skills",
    "targetDir": ".github/skills",
    "userTargetDir": ".copilot/skills",
    "mode": "directory"
  },
  {
    "name": "cortex-code-agents",
    "tool": "cortex-code",
    "cliName": "cortex-code",
    "subtype": "agents",
    "configPath": [
      "cortex-code",
      "agents"
    ],
    "defaultSourceDir": ".cortex/agents",
    "targetDir": ".cortex/agents",
    "userTargetDir": ".snowflake/cortex/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "cortex-code-md",
    "tool": "cortex-code",
    "cliName": "cortex-code",
    "subtype": "md",
    "configPath": [
      "cortex-code",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "cortex-code-skills",
    "tool": "cortex-code",
    "cliName": "cortex-code",
    "subtype": "skills",
    "configPath": [
      "cortex-code",
      "skills"
    ],
    "defaultSourceDir": ".cortex/skills",
    "targetDir": ".cortex/skills",
    "userTargetDir": ".snowflake/cortex/skills",
    "mode": "directory"
  },
  {
    "name": "crush-commands",
    "tool": "crush",
    "cliName": "crush",
    "subtype": "commands",
    "configPath": [
      "crush",
      "commands"
    ],
    "defaultSourceDir": ".crush/commands",
    "targetDir": ".crush/commands",
    "userTargetDir": ".config/crush/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "crush-md",
    "tool": "crush",
    "cliName": "crush",
    "subtype": "md",
    "configPath": [
      "crush",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".config/crush",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "crush-skills",
    "tool": "crush",
    "cliName": "crush",
    "subtype": "skills",
    "configPath": [
      "crush",
      "skills"
    ],
    "defaultSourceDir": ".crush/skills",
    "targetDir": ".crush/skills",
    "userTargetDir": ".config/crush/skills",
    "mode": "directory"
  },
  {
    "name": "cursor-agents",
    "tool": "cursor",
    "cliName": "cursor",
    "subtype": "agents",
    "configPath": [
      "cursor",
      "agents"
    ],
    "defaultSourceDir": ".cursor/agents",
    "targetDir": ".cursor/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "cursor-commands",
    "tool": "cursor",
    "cliName": "cursor",
    "subtype": "commands",
    "configPath": [
      "cursor",
      "commands"
    ],
    "defaultSourceDir": ".cursor/commands",
    "targetDir": ".cursor/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "cursor-rules",
    "tool": "cursor",
    "cliName": "cursor",
    "subtype": "rules",
    "configPath": [
      "cursor",
      "rules"
    ],
    "defaultSourceDir": ".cursor/rules",
    "targetDir": ".cursor/rules",
    "mode": "hybrid",
    "hybridFileSuffixes": [
      ".mdc",
      ".md"
    ]
  },
  {
    "name": "cursor-skills",
    "tool": "cursor",
    "cliName": "cursor",
    "subtype": "skills",
    "configPath": [
      "cursor",
      "skills"
    ],
    "defaultSourceDir": ".cursor/skills",
    "targetDir": ".cursor/skills",
    "mode": "directory"
  },
  {
    "name": "deepagents-agents",
    "tool": "deepagents",
    "cliName": "deepagents",
    "subtype": "agents",
    "configPath": [
      "deepagents",
      "agents"
    ],
    "defaultSourceDir": ".deepagents/agents",
    "targetDir": ".deepagents/agents",
    "userTargetDir": ".deepagents/agent/agents",
    "mode": "directory"
  },
  {
    "name": "deepagents-md",
    "tool": "deepagents",
    "cliName": "deepagents",
    "subtype": "md",
    "configPath": [
      "deepagents",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".deepagents/agent",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "deepagents-skills",
    "tool": "deepagents",
    "cliName": "deepagents",
    "subtype": "skills",
    "configPath": [
      "deepagents",
      "skills"
    ],
    "defaultSourceDir": ".deepagents/skills",
    "targetDir": ".deepagents/skills",
    "userTargetDir": ".deepagents/agent/skills",
    "mode": "directory"
  },
  {
    "name": "deepseek-md",
    "tool": "deepseek",
    "cliName": "dsh",
    "subtype": "md",
    "configPath": [
      "deepseek",
      "md"
    ],
    "defaultSourceDir": ".dsh",
    "targetDir": ".",
    "userTargetDir": ".dsh",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "deepseek-skills",
    "tool": "deepseek",
    "cliName": "dsh",
    "subtype": "skills",
    "configPath": [
      "deepseek",
      "skills"
    ],
    "defaultSourceDir": ".dsh/skills",
    "targetDir": ".dsh/skills",
    "userTargetDir": ".dsh/skills",
    "mode": "hybrid",
    "hybridFileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "devin-agents",
    "tool": "devin",
    "cliName": "devin",
    "subtype": "agents",
    "configPath": [
      "devin",
      "agents"
    ],
    "defaultSourceDir": ".devin/agents",
    "targetDir": ".devin/agents",
    "userTargetDir": ".config/devin/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "devin-md",
    "tool": "devin",
    "cliName": "devin",
    "subtype": "md",
    "configPath": [
      "devin",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "devin-skills",
    "tool": "devin",
    "cliName": "devin",
    "subtype": "skills",
    "configPath": [
      "devin",
      "skills"
    ],
    "defaultSourceDir": ".devin/skills",
    "targetDir": ".devin/skills",
    "userTargetDir": ".config/devin/skills",
    "mode": "directory"
  },
  {
    "name": "factorydroid-agents",
    "tool": "factorydroid",
    "cliName": "droid",
    "subtype": "agents",
    "configPath": [
      "factorydroid",
      "agents"
    ],
    "defaultSourceDir": ".factory/droids",
    "targetDir": ".factory/droids",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "factorydroid-commands",
    "tool": "factorydroid",
    "cliName": "droid",
    "subtype": "commands",
    "configPath": [
      "factorydroid",
      "commands"
    ],
    "defaultSourceDir": ".factory/commands",
    "targetDir": ".factory/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "factorydroid-md",
    "tool": "factorydroid",
    "cliName": "droid",
    "subtype": "md",
    "configPath": [
      "factorydroid",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".factory",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "factorydroid-skills",
    "tool": "factorydroid",
    "cliName": "droid",
    "subtype": "skills",
    "configPath": [
      "factorydroid",
      "skills"
    ],
    "defaultSourceDir": ".factory/skills",
    "targetDir": ".factory/skills",
    "mode": "directory"
  },
  {
    "name": "firebender-skills",
    "tool": "firebender",
    "cliName": "firebender",
    "subtype": "skills",
    "configPath": [
      "firebender",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".agents/skills",
    "mode": "directory"
  },
  {
    "name": "forgecode-md",
    "tool": "forgecode",
    "cliName": "forgecode",
    "subtype": "md",
    "configPath": [
      "forgecode",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": "forge",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "forgecode-skills",
    "tool": "forgecode",
    "cliName": "forgecode",
    "subtype": "skills",
    "configPath": [
      "forgecode",
      "skills"
    ],
    "defaultSourceDir": ".forge/skills",
    "targetDir": ".forge/skills",
    "userTargetDir": "forge/skills",
    "mode": "directory"
  },
  {
    "name": "fx-agents",
    "tool": "fx",
    "cliName": "fx",
    "subtype": "agents",
    "configPath": [
      "fx",
      "agents"
    ],
    "defaultSourceDir": ".fx/agents",
    "targetDir": ".fx/agents",
    "userTargetDir": ".fx/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "fx-md",
    "tool": "fx",
    "cliName": "fx",
    "subtype": "md",
    "configPath": [
      "fx",
      "md"
    ],
    "defaultSourceDir": ".fx",
    "targetDir": ".fx",
    "userTargetDir": ".fx",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "fx-skills",
    "tool": "fx",
    "cliName": "fx",
    "subtype": "skills",
    "configPath": [
      "fx",
      "skills"
    ],
    "defaultSourceDir": ".fx/skills",
    "targetDir": ".fx/skills",
    "userTargetDir": ".fx/skills",
    "mode": "directory"
  },
  {
    "name": "gemini-agents",
    "tool": "gemini",
    "cliName": "gemini",
    "subtype": "agents",
    "configPath": [
      "gemini",
      "agents"
    ],
    "defaultSourceDir": ".gemini/agents",
    "targetDir": ".gemini/agents",
    "userTargetDir": ".gemini/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "gemini-commands",
    "tool": "gemini",
    "cliName": "gemini",
    "subtype": "commands",
    "configPath": [
      "gemini",
      "commands"
    ],
    "defaultSourceDir": ".gemini/commands",
    "targetDir": ".gemini/commands",
    "userTargetDir": ".gemini/commands",
    "mode": "file",
    "fileSuffixes": [
      ".toml"
    ]
  },
  {
    "name": "gemini-md",
    "tool": "gemini",
    "cliName": "gemini",
    "subtype": "md",
    "configPath": [
      "gemini",
      "md"
    ],
    "defaultSourceDir": ".gemini",
    "targetDir": ".gemini",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "gemini-skills",
    "tool": "gemini",
    "cliName": "gemini",
    "subtype": "skills",
    "configPath": [
      "gemini",
      "skills"
    ],
    "defaultSourceDir": ".gemini/skills",
    "targetDir": ".gemini/skills",
    "userTargetDir": ".gemini/skills",
    "mode": "directory"
  },
  {
    "name": "gitlab-duo-agents",
    "tool": "gitlab-duo",
    "cliName": "gitlab-duo",
    "subtype": "agents",
    "configPath": [
      "gitlab-duo",
      "agents"
    ],
    "defaultSourceDir": ".agents/agents",
    "targetDir": ".agents/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "gitlab-duo-commands",
    "tool": "gitlab-duo",
    "cliName": "gitlab-duo",
    "subtype": "commands",
    "configPath": [
      "gitlab-duo",
      "commands"
    ],
    "defaultSourceDir": ".agents/commands",
    "targetDir": ".agents/commands",
    "userTargetDir": ".gitlab/duo/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "gitlab-duo-rules",
    "tool": "gitlab-duo",
    "cliName": "gitlab-duo",
    "subtype": "rules",
    "configPath": [
      "gitlab-duo",
      "rules"
    ],
    "defaultSourceDir": ".gitlab/duo",
    "targetDir": ".gitlab/duo",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "gitlab-duo-skills",
    "tool": "gitlab-duo",
    "cliName": "gitlab-duo",
    "subtype": "skills",
    "configPath": [
      "gitlab-duo",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".agents/skills",
    "mode": "directory"
  },
  {
    "name": "goose-agents",
    "tool": "goose",
    "cliName": "goose",
    "subtype": "agents",
    "configPath": [
      "goose",
      "agents"
    ],
    "defaultSourceDir": ".goose/agents",
    "targetDir": ".goose/agents",
    "userTargetDir": ".config/goose/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "goose-commands",
    "tool": "goose",
    "cliName": "goose",
    "subtype": "commands",
    "configPath": [
      "goose",
      "commands"
    ],
    "defaultSourceDir": ".goose/recipes",
    "targetDir": ".goose/recipes",
    "userTargetDir": ".config/goose/recipes",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "goose-rules",
    "tool": "goose",
    "cliName": "goose",
    "subtype": "rules",
    "configPath": [
      "goose",
      "rules"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".config/goose",
    "mode": "file",
    "fileSuffixes": [
      ".goosehints",
      ".md"
    ]
  },
  {
    "name": "goose-skills",
    "tool": "goose",
    "cliName": "goose",
    "subtype": "skills",
    "configPath": [
      "goose",
      "skills"
    ],
    "defaultSourceDir": ".goose/skills",
    "targetDir": ".goose/skills",
    "userTargetDir": ".config/goose/skills",
    "mode": "directory"
  },
  {
    "name": "grok-build-agents",
    "tool": "grok-build",
    "cliName": "grok-build",
    "subtype": "agents",
    "configPath": [
      "grok-build",
      "agents"
    ],
    "defaultSourceDir": ".grok/agents",
    "targetDir": ".grok/agents",
    "userTargetDir": ".grok/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "grok-build-commands",
    "tool": "grok-build",
    "cliName": "grok-build",
    "subtype": "commands",
    "configPath": [
      "grok-build",
      "commands"
    ],
    "defaultSourceDir": ".grok/commands",
    "targetDir": ".grok/commands",
    "userTargetDir": ".grok/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "grok-build-md",
    "tool": "grok-build",
    "cliName": "grok-build",
    "subtype": "md",
    "configPath": [
      "grok-build",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".grok",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "grok-build-rules",
    "tool": "grok-build",
    "cliName": "grok-build",
    "subtype": "rules",
    "configPath": [
      "grok-build",
      "rules"
    ],
    "defaultSourceDir": ".grok/rules",
    "targetDir": ".grok/rules",
    "userTargetDir": ".grok/rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "grok-build-skills",
    "tool": "grok-build",
    "cliName": "grok-build",
    "subtype": "skills",
    "configPath": [
      "grok-build",
      "skills"
    ],
    "defaultSourceDir": ".grok/skills",
    "targetDir": ".grok/skills",
    "userTargetDir": ".grok/skills",
    "mode": "directory"
  },
  {
    "name": "hermes-md",
    "tool": "hermes",
    "cliName": "hermes",
    "subtype": "md",
    "configPath": [
      "hermes",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "hermes-skills",
    "tool": "hermes",
    "cliName": "hermes",
    "subtype": "skills",
    "configPath": [
      "hermes",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".hermes/skills",
    "mode": "directory"
  },
  {
    "name": "jcode-skills",
    "tool": "jcode",
    "cliName": "jcode",
    "subtype": "skills",
    "configPath": [
      "jcode",
      "skills"
    ],
    "defaultSourceDir": ".jcode/skills",
    "targetDir": ".jcode/skills",
    "userTargetDir": ".jcode/skills",
    "mode": "directory"
  },
  {
    "name": "junie-agents",
    "tool": "junie",
    "cliName": "junie",
    "subtype": "agents",
    "configPath": [
      "junie",
      "agents"
    ],
    "defaultSourceDir": ".junie/agents",
    "targetDir": ".junie/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "junie-commands",
    "tool": "junie",
    "cliName": "junie",
    "subtype": "commands",
    "configPath": [
      "junie",
      "commands"
    ],
    "defaultSourceDir": ".junie/commands",
    "targetDir": ".junie/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "junie-rules",
    "tool": "junie",
    "cliName": "junie",
    "subtype": "rules",
    "configPath": [
      "junie",
      "rules"
    ],
    "defaultSourceDir": ".junie/rules",
    "targetDir": ".junie/rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "junie-skills",
    "tool": "junie",
    "cliName": "junie",
    "subtype": "skills",
    "configPath": [
      "junie",
      "skills"
    ],
    "defaultSourceDir": ".junie/skills",
    "targetDir": ".junie/skills",
    "mode": "directory"
  },
  {
    "name": "kilo-agents",
    "tool": "kilo",
    "cliName": "kilo",
    "subtype": "agents",
    "configPath": [
      "kilo",
      "agents"
    ],
    "defaultSourceDir": ".kilo/agents",
    "targetDir": ".kilo/agents",
    "userTargetDir": ".config/kilo/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "kilo-commands",
    "tool": "kilo",
    "cliName": "kilo",
    "subtype": "commands",
    "configPath": [
      "kilo",
      "commands"
    ],
    "defaultSourceDir": ".kilo/commands",
    "targetDir": ".kilo/commands",
    "userTargetDir": ".config/kilo/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "kilo-md",
    "tool": "kilo",
    "cliName": "kilo",
    "subtype": "md",
    "configPath": [
      "kilo",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".config/kilo",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "kilo-skills",
    "tool": "kilo",
    "cliName": "kilo",
    "subtype": "skills",
    "configPath": [
      "kilo",
      "skills"
    ],
    "defaultSourceDir": ".kilo/skills",
    "targetDir": ".kilo/skills",
    "mode": "directory"
  },
  {
    "name": "kimchi-skills",
    "tool": "kimchi",
    "cliName": "kimchi",
    "subtype": "skills",
    "configPath": [
      "kimchi",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".agents/skills",
    "mode": "directory"
  },
  {
    "name": "kimi-agents",
    "tool": "kimi",
    "cliName": "kimi",
    "subtype": "agents",
    "configPath": [
      "kimi",
      "agents"
    ],
    "defaultSourceDir": ".kimi/agents",
    "targetDir": ".kimi/agents",
    "userTargetDir": ".kimi/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "kimi-md",
    "tool": "kimi",
    "cliName": "kimi",
    "subtype": "md",
    "configPath": [
      "kimi",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".kimi",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "kimi-skills",
    "tool": "kimi",
    "cliName": "kimi",
    "subtype": "skills",
    "configPath": [
      "kimi",
      "skills"
    ],
    "defaultSourceDir": ".kimi/skills",
    "targetDir": ".kimi/skills",
    "userTargetDir": ".kimi/skills",
    "mode": "directory"
  },
  {
    "name": "kiro-agents",
    "tool": "kiro",
    "cliName": "kiro",
    "subtype": "agents",
    "configPath": [
      "kiro",
      "agents"
    ],
    "defaultSourceDir": ".kiro/agents",
    "targetDir": ".kiro/agents",
    "userTargetDir": ".kiro/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "kiro-prompts",
    "tool": "kiro",
    "cliName": "kiro",
    "subtype": "prompts",
    "configPath": [
      "kiro",
      "prompts"
    ],
    "defaultSourceDir": ".kiro/prompts",
    "targetDir": ".kiro/prompts",
    "userTargetDir": ".kiro/prompts",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "kiro-rules",
    "tool": "kiro",
    "cliName": "kiro",
    "subtype": "rules",
    "configPath": [
      "kiro",
      "rules"
    ],
    "defaultSourceDir": ".kiro/steering",
    "targetDir": ".kiro/steering",
    "userTargetDir": ".kiro/steering",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "kiro-skills",
    "tool": "kiro",
    "cliName": "kiro",
    "subtype": "skills",
    "configPath": [
      "kiro",
      "skills"
    ],
    "defaultSourceDir": ".kiro/skills",
    "targetDir": ".kiro/skills",
    "userTargetDir": ".kiro/skills",
    "mode": "directory"
  },
  {
    "name": "kode-md",
    "tool": "kode",
    "cliName": "kode",
    "subtype": "md",
    "configPath": [
      "kode",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "kode-skills",
    "tool": "kode",
    "cliName": "kode",
    "subtype": "skills",
    "configPath": [
      "kode",
      "skills"
    ],
    "defaultSourceDir": ".kode/skills",
    "targetDir": ".kode/skills",
    "userTargetDir": ".kode/skills",
    "mode": "directory"
  },
  {
    "name": "letta-code-agents",
    "tool": "letta-code",
    "cliName": "letta-code",
    "subtype": "agents",
    "configPath": [
      "letta-code",
      "agents"
    ],
    "defaultSourceDir": ".letta/agents",
    "targetDir": ".letta/agents",
    "userTargetDir": ".letta/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "letta-code-skills",
    "tool": "letta-code",
    "cliName": "letta-code",
    "subtype": "skills",
    "configPath": [
      "letta-code",
      "skills"
    ],
    "defaultSourceDir": ".letta/skills",
    "targetDir": ".letta/skills",
    "userTargetDir": ".letta/skills",
    "mode": "directory"
  },
  {
    "name": "lingma-skills",
    "tool": "lingma",
    "cliName": "lingma",
    "subtype": "skills",
    "configPath": [
      "lingma",
      "skills"
    ],
    "defaultSourceDir": ".lingma/skills",
    "targetDir": ".lingma/skills",
    "userTargetDir": ".lingma/skills",
    "mode": "directory"
  },
  {
    "name": "mcpjam-skills",
    "tool": "mcpjam",
    "cliName": "mcpjam",
    "subtype": "skills",
    "configPath": [
      "mcpjam",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".agents/skills",
    "mode": "directory"
  },
  {
    "name": "mimocode-agents",
    "tool": "mimocode",
    "cliName": "mimocode",
    "subtype": "agents",
    "configPath": [
      "mimocode",
      "agents"
    ],
    "defaultSourceDir": ".mimocode/agents",
    "targetDir": ".mimocode/agents",
    "userTargetDir": ".config/mimocode/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "mimocode-commands",
    "tool": "mimocode",
    "cliName": "mimocode",
    "subtype": "commands",
    "configPath": [
      "mimocode",
      "commands"
    ],
    "defaultSourceDir": ".mimocode/commands",
    "targetDir": ".mimocode/commands",
    "userTargetDir": ".config/mimocode/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "mimocode-md",
    "tool": "mimocode",
    "cliName": "mimocode",
    "subtype": "md",
    "configPath": [
      "mimocode",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".config/mimocode",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "mimocode-skills",
    "tool": "mimocode",
    "cliName": "mimocode",
    "subtype": "skills",
    "configPath": [
      "mimocode",
      "skills"
    ],
    "defaultSourceDir": ".mimocode/skills",
    "targetDir": ".mimocode/skills",
    "userTargetDir": ".config/mimocode/skills",
    "mode": "directory"
  },
  {
    "name": "minimax-code-skills",
    "tool": "minimax-code",
    "cliName": "minimax-code",
    "subtype": "skills",
    "configPath": [
      "minimax-code",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".agents/skills",
    "mode": "directory"
  },
  {
    "name": "mistral-vibe-agents",
    "tool": "mistral-vibe",
    "cliName": "mistral-vibe",
    "subtype": "agents",
    "configPath": [
      "mistral-vibe",
      "agents"
    ],
    "defaultSourceDir": ".vibe/agents",
    "targetDir": ".vibe/agents",
    "userTargetDir": ".vibe/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "mistral-vibe-prompts",
    "tool": "mistral-vibe",
    "cliName": "mistral-vibe",
    "subtype": "prompts",
    "configPath": [
      "mistral-vibe",
      "prompts"
    ],
    "defaultSourceDir": ".vibe/prompts",
    "targetDir": ".vibe/prompts",
    "userTargetDir": ".vibe/prompts",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "mistral-vibe-skills",
    "tool": "mistral-vibe",
    "cliName": "mistral-vibe",
    "subtype": "skills",
    "configPath": [
      "mistral-vibe",
      "skills"
    ],
    "defaultSourceDir": ".vibe/skills",
    "targetDir": ".vibe/skills",
    "userTargetDir": ".vibe/skills",
    "mode": "directory"
  },
  {
    "name": "musecode-agents",
    "tool": "musecode",
    "cliName": "musecode",
    "subtype": "agents",
    "configPath": [
      "musecode",
      "agents"
    ],
    "defaultSourceDir": ".agents/agents",
    "targetDir": ".agents/agents",
    "userTargetDir": ".config/muse/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "musecode-md",
    "tool": "musecode",
    "cliName": "musecode",
    "subtype": "md",
    "configPath": [
      "musecode",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "musecode-skills",
    "tool": "musecode",
    "cliName": "musecode",
    "subtype": "skills",
    "configPath": [
      "musecode",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".config/muse/skills",
    "mode": "directory"
  },
  {
    "name": "mux-skills",
    "tool": "mux",
    "cliName": "mux",
    "subtype": "skills",
    "configPath": [
      "mux",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".agents/skills",
    "mode": "directory"
  },
  {
    "name": "neovate-skills",
    "tool": "neovate",
    "cliName": "neovate",
    "subtype": "skills",
    "configPath": [
      "neovate",
      "skills"
    ],
    "defaultSourceDir": ".neovate/skills",
    "targetDir": ".neovate/skills",
    "userTargetDir": ".neovate/skills",
    "mode": "directory"
  },
  {
    "name": "ona-skills",
    "tool": "ona",
    "cliName": "ona",
    "subtype": "skills",
    "configPath": [
      "ona",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".ona/skills",
    "mode": "directory"
  },
  {
    "name": "openbitfun-agents",
    "tool": "openbitfun",
    "cliName": "openbitfun",
    "subtype": "agents",
    "configPath": [
      "openbitfun",
      "agents"
    ],
    "defaultSourceDir": ".openbitfun/agents",
    "targetDir": ".openbitfun/agents",
    "userTargetDir": ".openbitfun/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "openbitfun-skills",
    "tool": "openbitfun",
    "cliName": "openbitfun",
    "subtype": "skills",
    "configPath": [
      "openbitfun",
      "skills"
    ],
    "defaultSourceDir": ".openbitfun/skills",
    "targetDir": ".openbitfun/skills",
    "userTargetDir": ".openbitfun/skills",
    "mode": "directory"
  },
  {
    "name": "openclaw-md",
    "tool": "openclaw",
    "cliName": "openclaw",
    "subtype": "md",
    "configPath": [
      "openclaw",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".openclaw/workspace",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "openclaw-skills",
    "tool": "openclaw",
    "cliName": "openclaw",
    "subtype": "skills",
    "configPath": [
      "openclaw",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".openclaw/skills",
    "mode": "directory"
  },
  {
    "name": "opencode-agents",
    "tool": "opencode",
    "cliName": "opencode",
    "subtype": "agents",
    "configPath": [
      "opencode",
      "agents"
    ],
    "defaultSourceDir": ".opencode/agents",
    "targetDir": ".opencode/agents",
    "userTargetDir": ".config/opencode/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "opencode-commands",
    "tool": "opencode",
    "cliName": "opencode",
    "subtype": "commands",
    "configPath": [
      "opencode",
      "commands"
    ],
    "defaultSourceDir": ".opencode/commands",
    "targetDir": ".opencode/commands",
    "userTargetDir": ".config/opencode/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "opencode-md",
    "tool": "opencode",
    "cliName": "opencode",
    "subtype": "md",
    "configPath": [
      "opencode",
      "md"
    ],
    "defaultSourceDir": ".opencode",
    "targetDir": ".",
    "userTargetDir": ".config/opencode",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "opencode-rules",
    "tool": "opencode",
    "cliName": "opencode",
    "subtype": "rules",
    "configPath": [
      "opencode",
      "rules"
    ],
    "defaultSourceDir": ".opencode/rules",
    "targetDir": ".opencode/rules",
    "userTargetDir": ".config/opencode/rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "opencode-skills",
    "tool": "opencode",
    "cliName": "opencode",
    "subtype": "skills",
    "configPath": [
      "opencode",
      "skills"
    ],
    "defaultSourceDir": ".opencode/skills",
    "targetDir": ".opencode/skills",
    "userTargetDir": ".config/opencode/skills",
    "mode": "directory"
  },
  {
    "name": "opencode-tools",
    "tool": "opencode",
    "cliName": "opencode",
    "subtype": "tools",
    "configPath": [
      "opencode",
      "tools"
    ],
    "defaultSourceDir": ".opencode/tools",
    "targetDir": ".opencode/tools",
    "userTargetDir": ".config/opencode/tools",
    "mode": "file",
    "fileSuffixes": [
      ".ts",
      ".js"
    ]
  },
  {
    "name": "openhands-agents",
    "tool": "openhands",
    "cliName": "openhands",
    "subtype": "agents",
    "configPath": [
      "openhands",
      "agents"
    ],
    "defaultSourceDir": ".openhands/agents",
    "targetDir": ".openhands/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "openhands-rules",
    "tool": "openhands",
    "cliName": "openhands",
    "subtype": "rules",
    "configPath": [
      "openhands",
      "rules"
    ],
    "defaultSourceDir": ".openhands/skills/rules",
    "targetDir": ".openhands/skills/rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "openhands-skills",
    "tool": "openhands",
    "cliName": "openhands",
    "subtype": "skills",
    "configPath": [
      "openhands",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".agents/skills",
    "mode": "directory"
  },
  {
    "name": "pi-md",
    "tool": "pi",
    "cliName": "pi",
    "subtype": "md",
    "configPath": [
      "pi",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".pi/agent",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "pi-prompts",
    "tool": "pi",
    "cliName": "pi",
    "subtype": "prompts",
    "configPath": [
      "pi",
      "prompts"
    ],
    "defaultSourceDir": ".pi/prompts",
    "targetDir": ".pi/prompts",
    "userTargetDir": ".pi/agent/prompts",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "pi-skills",
    "tool": "pi",
    "cliName": "pi",
    "subtype": "skills",
    "configPath": [
      "pi",
      "skills"
    ],
    "defaultSourceDir": ".pi/skills",
    "targetDir": ".pi/skills",
    "userTargetDir": ".pi/agent/skills",
    "mode": "directory"
  },
  {
    "name": "pochi-skills",
    "tool": "pochi",
    "cliName": "pochi",
    "subtype": "skills",
    "configPath": [
      "pochi",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".agents/skills",
    "mode": "directory"
  },
  {
    "name": "pool-skills",
    "tool": "pool",
    "cliName": "pool",
    "subtype": "skills",
    "configPath": [
      "pool",
      "skills"
    ],
    "defaultSourceDir": ".poolside/skills",
    "targetDir": ".poolside/skills",
    "userTargetDir": ".config/poolside/skills",
    "mode": "directory"
  },
  {
    "name": "qoder-agents",
    "tool": "qoder",
    "cliName": "qoder",
    "subtype": "agents",
    "configPath": [
      "qoder",
      "agents"
    ],
    "defaultSourceDir": ".qoder/agents",
    "targetDir": ".qoder/agents",
    "userTargetDir": ".qoder/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "qoder-commands",
    "tool": "qoder",
    "cliName": "qoder",
    "subtype": "commands",
    "configPath": [
      "qoder",
      "commands"
    ],
    "defaultSourceDir": ".qoder/commands",
    "targetDir": ".qoder/commands",
    "userTargetDir": ".qoder/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "qoder-md",
    "tool": "qoder",
    "cliName": "qoder",
    "subtype": "md",
    "configPath": [
      "qoder",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".qoder",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "qoder-rules",
    "tool": "qoder",
    "cliName": "qoder",
    "subtype": "rules",
    "configPath": [
      "qoder",
      "rules"
    ],
    "defaultSourceDir": ".qoder/rules",
    "targetDir": ".qoder/rules",
    "userTargetDir": ".qoder/rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "qoder-skills",
    "tool": "qoder",
    "cliName": "qoder",
    "subtype": "skills",
    "configPath": [
      "qoder",
      "skills"
    ],
    "defaultSourceDir": ".qoder/skills",
    "targetDir": ".qoder/skills",
    "userTargetDir": ".qoder/skills",
    "mode": "directory"
  },
  {
    "name": "qoder-cn-agents",
    "tool": "qoder-cn",
    "cliName": "qoder-cn",
    "subtype": "agents",
    "configPath": [
      "qoder-cn",
      "agents"
    ],
    "defaultSourceDir": ".qoder/agents",
    "targetDir": ".qoder/agents",
    "userTargetDir": ".qoder-cn/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "qoder-cn-commands",
    "tool": "qoder-cn",
    "cliName": "qoder-cn",
    "subtype": "commands",
    "configPath": [
      "qoder-cn",
      "commands"
    ],
    "defaultSourceDir": ".qoder/commands",
    "targetDir": ".qoder/commands",
    "userTargetDir": ".qoder-cn/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "qoder-cn-md",
    "tool": "qoder-cn",
    "cliName": "qoder-cn",
    "subtype": "md",
    "configPath": [
      "qoder-cn",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".qoder-cn",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "qoder-cn-rules",
    "tool": "qoder-cn",
    "cliName": "qoder-cn",
    "subtype": "rules",
    "configPath": [
      "qoder-cn",
      "rules"
    ],
    "defaultSourceDir": ".qoder/rules",
    "targetDir": ".qoder/rules",
    "userTargetDir": ".qoder-cn/rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "qoder-cn-skills",
    "tool": "qoder-cn",
    "cliName": "qoder-cn",
    "subtype": "skills",
    "configPath": [
      "qoder-cn",
      "skills"
    ],
    "defaultSourceDir": ".qoder/skills",
    "targetDir": ".qoder/skills",
    "userTargetDir": ".qoder-cn/skills",
    "mode": "directory"
  },
  {
    "name": "qwen-agents",
    "tool": "qwen",
    "cliName": "qwen",
    "subtype": "agents",
    "configPath": [
      "qwen",
      "agents"
    ],
    "defaultSourceDir": ".qwen/agents",
    "targetDir": ".qwen/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "qwen-commands",
    "tool": "qwen",
    "cliName": "qwen",
    "subtype": "commands",
    "configPath": [
      "qwen",
      "commands"
    ],
    "defaultSourceDir": ".qwen/commands",
    "targetDir": ".qwen/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "qwen-md",
    "tool": "qwen",
    "cliName": "qwen",
    "subtype": "md",
    "configPath": [
      "qwen",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".qwen",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "qwen-rules",
    "tool": "qwen",
    "cliName": "qwen",
    "subtype": "rules",
    "configPath": [
      "qwen",
      "rules"
    ],
    "defaultSourceDir": ".qwen/rules",
    "targetDir": ".qwen/rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "qwen-skills",
    "tool": "qwen",
    "cliName": "qwen",
    "subtype": "skills",
    "configPath": [
      "qwen",
      "skills"
    ],
    "defaultSourceDir": ".qwen/skills",
    "targetDir": ".qwen/skills",
    "mode": "directory"
  },
  {
    "name": "qwen-workflows",
    "tool": "qwen",
    "cliName": "qwen",
    "subtype": "workflows",
    "configPath": [
      "qwen",
      "workflows"
    ],
    "defaultSourceDir": ".qwen/workflows",
    "targetDir": ".qwen/workflows",
    "userTargetDir": ".qwen/workflows",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "reasonix-commands",
    "tool": "reasonix",
    "cliName": "reasonix",
    "subtype": "commands",
    "configPath": [
      "reasonix",
      "commands"
    ],
    "defaultSourceDir": ".reasonix/commands",
    "targetDir": ".reasonix/commands",
    "userTargetDir": ".reasonix/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "reasonix-md",
    "tool": "reasonix",
    "cliName": "reasonix",
    "subtype": "md",
    "configPath": [
      "reasonix",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".reasonix",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "reasonix-skills",
    "tool": "reasonix",
    "cliName": "reasonix",
    "subtype": "skills",
    "configPath": [
      "reasonix",
      "skills"
    ],
    "defaultSourceDir": ".reasonix/skills",
    "targetDir": ".reasonix/skills",
    "userTargetDir": ".reasonix/skills",
    "mode": "directory"
  },
  {
    "name": "replit-md",
    "tool": "replit",
    "cliName": "replit",
    "subtype": "md",
    "configPath": [
      "replit",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "replit-skills",
    "tool": "replit",
    "cliName": "replit",
    "subtype": "skills",
    "configPath": [
      "replit",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "mode": "directory"
  },
  {
    "name": "roo-commands",
    "tool": "roo",
    "cliName": "roo",
    "subtype": "commands",
    "configPath": [
      "roo",
      "commands"
    ],
    "defaultSourceDir": ".roo/commands",
    "targetDir": ".roo/commands",
    "userTargetDir": ".roo/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "roo-md",
    "tool": "roo",
    "cliName": "roo",
    "subtype": "md",
    "configPath": [
      "roo",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "roo-rules",
    "tool": "roo",
    "cliName": "roo",
    "subtype": "rules",
    "configPath": [
      "roo",
      "rules"
    ],
    "defaultSourceDir": ".roo/rules",
    "targetDir": ".roo/rules",
    "userTargetDir": ".roo/rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "roo-skills",
    "tool": "roo",
    "cliName": "roo",
    "subtype": "skills",
    "configPath": [
      "roo",
      "skills"
    ],
    "defaultSourceDir": ".roo/skills",
    "targetDir": ".roo/skills",
    "userTargetDir": ".roo/skills",
    "mode": "directory"
  },
  {
    "name": "rovodev-agents",
    "tool": "rovodev",
    "cliName": "rovodev",
    "subtype": "agents",
    "configPath": [
      "rovodev",
      "agents"
    ],
    "defaultSourceDir": ".rovodev/agents",
    "targetDir": ".rovodev/agents",
    "userTargetDir": ".rovodev/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "rovodev-commands",
    "tool": "rovodev",
    "cliName": "rovodev",
    "subtype": "commands",
    "configPath": [
      "rovodev",
      "commands"
    ],
    "defaultSourceDir": ".rovodev/commands",
    "targetDir": ".rovodev/commands",
    "userTargetDir": ".rovodev/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "rovodev-md",
    "tool": "rovodev",
    "cliName": "rovodev",
    "subtype": "md",
    "configPath": [
      "rovodev",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".rovodev",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "rovodev-skills",
    "tool": "rovodev",
    "cliName": "rovodev",
    "subtype": "skills",
    "configPath": [
      "rovodev",
      "skills"
    ],
    "defaultSourceDir": ".rovodev/skills",
    "targetDir": ".rovodev/skills",
    "userTargetDir": ".rovodev/skills",
    "mode": "directory"
  },
  {
    "name": "tabnine-agents",
    "tool": "tabnine",
    "cliName": "tabnine",
    "subtype": "agents",
    "configPath": [
      "tabnine",
      "agents"
    ],
    "defaultSourceDir": ".tabnine/agent/agents",
    "targetDir": ".tabnine/agent/agents",
    "userTargetDir": ".tabnine/agent/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "tabnine-commands",
    "tool": "tabnine",
    "cliName": "tabnine",
    "subtype": "commands",
    "configPath": [
      "tabnine",
      "commands"
    ],
    "defaultSourceDir": ".tabnine/agent/commands",
    "targetDir": ".tabnine/agent/commands",
    "userTargetDir": ".tabnine/agent/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "tabnine-md",
    "tool": "tabnine",
    "cliName": "tabnine",
    "subtype": "md",
    "configPath": [
      "tabnine",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".tabnine/agent",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "tabnine-skills",
    "tool": "tabnine",
    "cliName": "tabnine",
    "subtype": "skills",
    "configPath": [
      "tabnine",
      "skills"
    ],
    "defaultSourceDir": ".tabnine/agent/skills",
    "targetDir": ".tabnine/agent/skills",
    "userTargetDir": ".tabnine/agent/skills",
    "mode": "directory"
  },
  {
    "name": "takt-agents",
    "tool": "takt",
    "cliName": "takt",
    "subtype": "agents",
    "configPath": [
      "takt",
      "agents"
    ],
    "defaultSourceDir": ".takt/facets/personas",
    "targetDir": ".takt/facets/personas",
    "userTargetDir": ".takt/facets/personas",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "takt-commands",
    "tool": "takt",
    "cliName": "takt",
    "subtype": "commands",
    "configPath": [
      "takt",
      "commands"
    ],
    "defaultSourceDir": ".takt/facets/instructions",
    "targetDir": ".takt/facets/instructions",
    "userTargetDir": ".takt/facets/instructions",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "takt-skills",
    "tool": "takt",
    "cliName": "takt",
    "subtype": "skills",
    "configPath": [
      "takt",
      "skills"
    ],
    "defaultSourceDir": ".takt/facets/knowledge",
    "targetDir": ".takt/facets/knowledge",
    "userTargetDir": ".takt/facets/knowledge",
    "mode": "directory"
  },
  {
    "name": "theia-agents",
    "tool": "theia",
    "cliName": "theia",
    "subtype": "agents",
    "configPath": [
      "theia",
      "agents"
    ],
    "defaultSourceDir": ".agents/agents",
    "targetDir": ".agents/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "theia-commands",
    "tool": "theia",
    "cliName": "theia",
    "subtype": "commands",
    "configPath": [
      "theia",
      "commands"
    ],
    "defaultSourceDir": ".prompts",
    "targetDir": ".prompts",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "theia-md",
    "tool": "theia",
    "cliName": "theia",
    "subtype": "md",
    "configPath": [
      "theia",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "theia-skills",
    "tool": "theia",
    "cliName": "theia",
    "subtype": "skills",
    "configPath": [
      "theia",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".agents/skills",
    "mode": "directory"
  },
  {
    "name": "trae-agents",
    "tool": "trae",
    "cliName": "trae",
    "subtype": "agents",
    "configPath": [
      "trae",
      "agents"
    ],
    "defaultSourceDir": ".trae/agents",
    "targetDir": ".trae/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "trae-commands",
    "tool": "trae",
    "cliName": "trae",
    "subtype": "commands",
    "configPath": [
      "trae",
      "commands"
    ],
    "defaultSourceDir": ".trae/commands",
    "targetDir": ".trae/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "trae-md",
    "tool": "trae",
    "cliName": "trae",
    "subtype": "md",
    "configPath": [
      "trae",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "trae-rules",
    "tool": "trae",
    "cliName": "trae",
    "subtype": "rules",
    "configPath": [
      "trae",
      "rules"
    ],
    "defaultSourceDir": ".trae/rules",
    "targetDir": ".trae/rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "trae-skills",
    "tool": "trae",
    "cliName": "trae",
    "subtype": "skills",
    "configPath": [
      "trae",
      "skills"
    ],
    "defaultSourceDir": ".trae/skills",
    "targetDir": ".trae/skills",
    "mode": "directory"
  },
  {
    "name": "trae-cn-rules",
    "tool": "trae-cn",
    "cliName": "trae-cn",
    "subtype": "rules",
    "configPath": [
      "trae-cn",
      "rules"
    ],
    "defaultSourceDir": ".trae/rules",
    "targetDir": ".trae/rules",
    "userTargetDir": ".trae-cn/user_rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "trae-cn-skills",
    "tool": "trae-cn",
    "cliName": "trae-cn",
    "subtype": "skills",
    "configPath": [
      "trae-cn",
      "skills"
    ],
    "defaultSourceDir": ".trae/skills",
    "targetDir": ".trae/skills",
    "userTargetDir": ".trae-cn/skills",
    "mode": "directory"
  },
  {
    "name": "warp-md",
    "tool": "warp",
    "cliName": "warp",
    "subtype": "md",
    "configPath": [
      "warp",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "warp-skills",
    "tool": "warp",
    "cliName": "warp",
    "subtype": "skills",
    "configPath": [
      "warp",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "mode": "directory"
  },
  {
    "name": "windsurf-commands",
    "tool": "windsurf",
    "cliName": "windsurf",
    "subtype": "commands",
    "configPath": [
      "windsurf",
      "commands"
    ],
    "defaultSourceDir": ".windsurf/workflows",
    "targetDir": ".windsurf/workflows",
    "userTargetDir": ".codeium/windsurf/global_workflows",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "windsurf-rules",
    "tool": "windsurf",
    "cliName": "windsurf",
    "subtype": "rules",
    "configPath": [
      "windsurf",
      "rules"
    ],
    "defaultSourceDir": ".windsurf/rules",
    "targetDir": ".windsurf/rules",
    "userTargetDir": ".codeium/windsurf/memories",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "windsurf-skills",
    "tool": "windsurf",
    "cliName": "windsurf",
    "subtype": "skills",
    "configPath": [
      "windsurf",
      "skills"
    ],
    "defaultSourceDir": ".windsurf/skills",
    "targetDir": ".windsurf/skills",
    "userTargetDir": ".codeium/windsurf/skills",
    "mode": "directory"
  },
  {
    "name": "workbuddy-skills",
    "tool": "workbuddy",
    "cliName": "workbuddy",
    "subtype": "skills",
    "configPath": [
      "workbuddy",
      "skills"
    ],
    "defaultSourceDir": ".workbuddy/skills",
    "targetDir": ".workbuddy/skills",
    "mode": "directory"
  },
  {
    "name": "xum-agents",
    "tool": "xum",
    "cliName": "xum",
    "subtype": "agents",
    "configPath": [
      "xum",
      "agents"
    ],
    "defaultSourceDir": ".xum/agents",
    "targetDir": ".xum/agents",
    "userTargetDir": ".xum/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "xum-md",
    "tool": "xum",
    "cliName": "xum",
    "subtype": "md",
    "configPath": [
      "xum",
      "md"
    ],
    "defaultSourceDir": ".xum",
    "targetDir": ".xum",
    "userTargetDir": ".xum",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "xum-skills",
    "tool": "xum",
    "cliName": "xum",
    "subtype": "skills",
    "configPath": [
      "xum",
      "skills"
    ],
    "defaultSourceDir": ".xum/skills",
    "targetDir": ".xum/skills",
    "userTargetDir": ".xum/skills",
    "mode": "directory"
  },
  {
    "name": "zcode-agents",
    "tool": "zcode",
    "cliName": "zcode",
    "subtype": "agents",
    "configPath": [
      "zcode",
      "agents"
    ],
    "defaultSourceDir": ".zcode/agents",
    "targetDir": ".zcode/agents",
    "userTargetDir": ".zcode/agents",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "zcode-commands",
    "tool": "zcode",
    "cliName": "zcode",
    "subtype": "commands",
    "configPath": [
      "zcode",
      "commands"
    ],
    "defaultSourceDir": ".zcode/commands",
    "targetDir": ".zcode/commands",
    "userTargetDir": ".zcode/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "zcode-md",
    "tool": "zcode",
    "cliName": "zcode",
    "subtype": "md",
    "configPath": [
      "zcode",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".zcode",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "zcode-skills",
    "tool": "zcode",
    "cliName": "zcode",
    "subtype": "skills",
    "configPath": [
      "zcode",
      "skills"
    ],
    "defaultSourceDir": ".zcode/skills",
    "targetDir": ".zcode/skills",
    "userTargetDir": ".zcode/skills",
    "mode": "directory"
  },
  {
    "name": "zcode-workflows",
    "tool": "zcode",
    "cliName": "zcode",
    "subtype": "workflows",
    "configPath": [
      "zcode",
      "workflows"
    ],
    "defaultSourceDir": ".zcode/workflows",
    "targetDir": ".zcode/workflows",
    "userTargetDir": ".zcode/workflows",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "zed-md",
    "tool": "zed",
    "cliName": "zed",
    "subtype": "md",
    "configPath": [
      "zed",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".config/zed",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "zed-skills",
    "tool": "zed",
    "cliName": "zed",
    "subtype": "skills",
    "configPath": [
      "zed",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".agents/skills",
    "mode": "directory"
  },
  {
    "name": "zencoder-skills",
    "tool": "zencoder",
    "cliName": "zencoder",
    "subtype": "skills",
    "configPath": [
      "zencoder",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".agents/skills",
    "mode": "directory"
  },
  {
    "name": "zenflow-skills",
    "tool": "zenflow",
    "cliName": "zenflow",
    "subtype": "skills",
    "configPath": [
      "zenflow",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".agents/skills",
    "mode": "directory"
  },
  {
    "name": "zero-agents",
    "tool": "zero",
    "cliName": "zero",
    "subtype": "agents",
    "configPath": [
      "zero",
      "agents"
    ],
    "defaultSourceDir": ".zero/specialists",
    "targetDir": ".zero/specialists",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "zero-md",
    "tool": "zero",
    "cliName": "zero",
    "subtype": "md",
    "configPath": [
      "zero",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "userTargetDir": ".config/zero",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "zero-skills",
    "tool": "zero",
    "cliName": "zero",
    "subtype": "skills",
    "configPath": [
      "zero",
      "skills"
    ],
    "defaultSourceDir": ".agents/skills",
    "targetDir": ".agents/skills",
    "userTargetDir": ".local/share/zero/skills",
    "mode": "directory"
  },
  {
    "name": "zoocode-commands",
    "tool": "zoocode",
    "cliName": "zoocode",
    "subtype": "commands",
    "configPath": [
      "zoocode",
      "commands"
    ],
    "defaultSourceDir": ".roo/commands",
    "targetDir": ".roo/commands",
    "userTargetDir": ".roo/commands",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "zoocode-md",
    "tool": "zoocode",
    "cliName": "zoocode",
    "subtype": "md",
    "configPath": [
      "zoocode",
      "md"
    ],
    "defaultSourceDir": ".",
    "targetDir": ".",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "zoocode-rules",
    "tool": "zoocode",
    "cliName": "zoocode",
    "subtype": "rules",
    "configPath": [
      "zoocode",
      "rules"
    ],
    "defaultSourceDir": ".roo/rules",
    "targetDir": ".roo/rules",
    "userTargetDir": ".roo/rules",
    "mode": "file",
    "fileSuffixes": [
      ".md"
    ]
  },
  {
    "name": "zoocode-skills",
    "tool": "zoocode",
    "cliName": "zoocode",
    "subtype": "skills",
    "configPath": [
      "zoocode",
      "skills"
    ],
    "defaultSourceDir": ".roo/skills",
    "targetDir": ".roo/skills",
    "userTargetDir": ".roo/skills",
    "mode": "directory"
  }
];

export const SPEC_TOOL_COUNT = 84 as const;
export const SPEC_ADAPTER_COUNT = 241 as const;

export const SPEC_ADAPTER_BY_NAME: ReadonlyMap<string, SpecAdapterDescriptor> = new Map(
  SPEC_ADAPTERS.map(adapter => [adapter.name, adapter])
);
