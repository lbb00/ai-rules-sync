# 工具指南

所有工具共用同一套命令形态：

```bash
ais <tool> <subtype> <add|rm|import|install|add-all> [name]
```

示例：

```bash
ais cursor rules add react
ais copilot instructions add coding-style
ais claude skills add code-review
ais agents-md file add .
```

[支持的工具](/zh/reference/supported-tools) 列出全部适配器、路径和后缀。下面这些页面补充了额外说明（Cursor 混合规则、Codex skills 路径、Warp 与 AGENTS.md 等）。

| 工具 | 指南 |
|------|------|
| AGENTS.md | [AGENTS.md](/zh/tools/agents-md) |
| Antigravity CLI (agy) | [Antigravity CLI (agy)](/zh/tools/antigravity-cli) |
| Claude Code | [Claude Code](/zh/tools/claude) |
| Cline | [Cline](/zh/tools/cline) |
| CodeBuddy | [CodeBuddy](/zh/tools/codebuddy) |
| Codex | [Codex](/zh/tools/codex) |
| Cursor | [Cursor](/zh/tools/cursor) |
| DeepSeek Harness (dsh) | [DeepSeek Harness (dsh)](/zh/tools/deepseek) |
| Gemini CLI | [Gemini CLI](/zh/tools/gemini) |
| GitHub Copilot | [GitHub Copilot](/zh/tools/copilot) |
| Goose | [Goose](/zh/tools/goose) |
| Kimi Code CLI | [Kimi Code CLI](/zh/tools/kimi) |
| Kiro | [Kiro](/zh/tools/kiro) |
| Mistral Vibe | [Mistral Vibe](/zh/tools/mistral-vibe) |
| OpenCode | [OpenCode](/zh/tools/opencode) |
| Pi Coding Agent | [Pi Coding Agent](/zh/tools/pi) |
| Qoder | [Qoder](/zh/tools/qoder) |
| Qwen Code | [Qwen Code](/zh/tools/qwen) |
| Roo Code | [Roo Code](/zh/tools/roo) |
| Trae | [Trae](/zh/tools/trae) |
| Warp | [Warp](/zh/tools/warp) |
| Windsurf | [Windsurf](/zh/tools/windsurf) |

其他工具（Aider、Amp、Continue、Junie、Zed 等）命令相同。查阅 `ais <tool> --help` 和 [目录参考](/zh/reference/supported-tools)。
