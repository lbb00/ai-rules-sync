# Tool Guides

AIS uses one command shape for every tool:

```bash
ais <tool> <subtype> <add|rm|import|install|add-all> [name]
```

Examples:

```bash
ais cursor rules add react
ais copilot instructions add coding-style
ais claude skills add code-review
ais agents-md file add .
```

[Supported Tools](/reference/supported-tools) lists every adapter, path, and suffix. Pages below cover the tools with extra notes (hybrid Cursor rules, Codex skills path, Warp vs AGENTS.md, …).

| Tool | Guide |
|------|-------|
| AGENTS.md | [AGENTS.md](/tools/agents-md) |
| Antigravity CLI (agy) | [Antigravity CLI (agy)](/tools/antigravity-cli) |
| Claude Code | [Claude Code](/tools/claude) |
| Cline | [Cline](/tools/cline) |
| CodeBuddy | [CodeBuddy](/tools/codebuddy) |
| Codex | [Codex](/tools/codex) |
| Cursor | [Cursor](/tools/cursor) |
| DeepSeek Harness (dsh) | [DeepSeek Harness (dsh)](/tools/deepseek) |
| Gemini CLI | [Gemini CLI](/tools/gemini) |
| GitHub Copilot | [GitHub Copilot](/tools/copilot) |
| Goose | [Goose](/tools/goose) |
| Kimi Code CLI | [Kimi Code CLI](/tools/kimi) |
| Kiro | [Kiro](/tools/kiro) |
| Mistral Vibe | [Mistral Vibe](/tools/mistral-vibe) |
| OpenCode | [OpenCode](/tools/opencode) |
| Pi Coding Agent | [Pi Coding Agent](/tools/pi) |
| Qoder | [Qoder](/tools/qoder) |
| Qwen Code | [Qwen Code](/tools/qwen) |
| Roo Code | [Roo Code](/tools/roo) |
| Trae | [Trae](/tools/trae) |
| Warp | [Warp](/tools/warp) |
| Windsurf | [Windsurf](/tools/windsurf) |

Other tools (Aider, Amp, Continue, Junie, Zed, …) use the same CLI. Look up `ais <tool> --help` and the [directory reference](/reference/supported-tools).
