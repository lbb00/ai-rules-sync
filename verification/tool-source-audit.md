# AI 编程工具一手源码与官方文档核验台账（First-Party Source Audit Ledger）

> 核验时间：2026-12-31（UTC+8）｜基线分支：`feat/cli-1.0-redesign`（核验前 `7c85d99`，86 工具 / 243 适配器）

## 1. 如实盘点：核验前 vs 核验后统计

### 核验前诚实盘点（86 工具 / 243 适配器）
- **此前已通过 Linux 实装 CLI 或一手源码/安装包核验**：24 个工具（`aider`、`agy/antigravity-cli`、`amp`、`augment`、`claude`、`cline`、`codebuddy`、`codex`、`command-code`、`continue`、`copilot`、`crush`、`deepagents`、`dsh/deepseek`、`gemini`、`kilo`、`kimi`、`letta-code`、`mimocode`、`mistral-vibe`、`opencode`、`pi`、`qoder`、`qwen`）。
- **此前仅参考 `dyoshikawa/rulesync`、`vercel-labs/skills` 或二手资料补入（未核对一手源码/官方文档）**：62 个工具（其中 27 个工具在 `docs/supported-tools.json` 中的 `docUrl` 甚至仍直接指向 `vercel-labs/skills` 或 `rulesync.dyoshikawa.com`）。

### 核验后分类汇总（84 工具 / 241 适配器，严格 A-Z 排序）
| 核验方式 | 数量 | 说明 |
| :--- | :---: | :--- |
| **一手源码 / 安装包核验**（Git 仓库源码或 npm 解包） | **41** | 直接拉取 GitHub 仓库或 `npm pack` 解包，逐行 `rg` 定位路径常量或源码内文档 |
| **闭源 / 官方文档一手核验** | **42** | 闭源商业 IDE / SaaS / 云端 CLI，均已交叉核验厂商一手官方文档 URL |
| **开放标准规范** | **1** | `agents-md`（`https://agents.md/`） |
| **已移除（无一手依据或重复工具）** | **2 工具 + 1 虚假适配器** | 移除 `codemaker`（官方文档无 skills 支持）、`rovo`（与 `rovodev` 重复且虚构 `~/.rovo/*`）、`aider-skills`（Aider 源码无 `.aider/skills`） |

---

## 2. 发现并修复的全部偏差清单（共 13 项代码/路径修正 + 26 项文档链接替换）

| # | 工具 | 资产类型 | 修正前 | 修正后 | 一手证据 |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `aider` | `skills` | `.aider/skills`（残留兼容） | **已移除** | `Aider-AI/aider` 源码与 `conventions.md` 仅支持 `CONVENTIONS.md`，无 `.aider/skills` |
| 2 | `codemaker` | 整个工具 | `.codemaker/skills` | **已移除** | `docs.codemaker.ai` 官方文档无任何 `.codemaker/skills` 或 Agent Skills 支持 |
| 3 | `rovo` | 整个工具 (4 适配器) | `.rovodev/*` + 虚构 `~/.rovo/*` | **已移除**（统一保留 `rovodev`） | Atlassian 官方文档仅存在 `.rovodev/skills/` 与 `~/.rovodev/skills/` |
| 4 | `agy (antigravity-cli)` | `agents` | 缺失 | **新增** `.agents/agents` (u: `.gemini/config/agents`) | `https://antigravity.google/docs/customization-discovery.md` 官方路径表 |
| 5 | `autohand-code` | `skills` | `.agents/skills` (u: `.agents/skills`) | `.autohand/skills` (u: `.autohand/skills`) | `autohandai/code-cli` `src/skills/types.ts:23-24` 原生路径定义 |
| 6 | `forgecode` | `skills` | u: `.agents/skills` | u: `forge/skills` | `antinomyhq/forge` `README.md:348-349`（全局路径为 `~/forge/skills`） |
| 7 | `forgecode` | `md` | 缺失 | **新增** `.` (u: `forge`) | `antinomyhq/forge` `README.md:356` & `crates/forge_services/src/instructions.rs:34` |
| 8 | `gitlab-duo` | `skills` | `.gitlab/duo/skills` | `.agents/skills` (u: `.agents/skills`) | GitLab 官方文档 `duo_agent_platform/customize/agent_skills/` |
| 9 | `kode` | `md` | 缺失 | **新增** `.` (`AGENTS.md`) | `shareAI-lab/Kode` `README.md:22` & `README.zh-CN.md:27` |
| 10 | `trae-cn` | `rules` | 缺失 | **新增** `.trae/rules` (u: `.trae-cn/user_rules`) | `https://docs.trae.cn/ide/rules` 官方文档 |
| 11 | `zed` | `skills` | 缺少 `userTargetDir` | u: `.agents/skills` | `zed-industries/zed` `docs/src/ai/rules.md:34` |
| 12 | `zero` | `md` | 缺少 `userTargetDir` | u: `.config/zero` | `Gitlawb/zero` `docs/EXTENDING.md` (`~/.config/zero/ZERO.md`) |
| 13 | `augment` & `gemini` | 全部 8 个适配器 | 隐式缺省 `userTargetDir` | 补全显式 `.augment/*` / `.gemini/*` | `@augmentcode/auggie@1.3.1` & `google-gemini/gemini-cli` |
| 14 | 26 个保留工具 | `docUrl` | 指向 `vercel-labs/skills` 或 `rulesync` | 全部替换为各自一手仓库/官方文档 URL | `docs/supported-tools.json` 零二手链接残留 |

---

## 3. 全量 A-Z 核验台账（84 个保留工具）

| # | 工具（CLI） | 核验方式 | 一手仓库 / 官方文档 URL | 源码文件 / 核验证据 | 已验证资产路径（项目 & 全局） | 核验结果 |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `adal` | 闭源/官方文档一手核验 | https://github.com/SylphAI-Inc/skills | SylphAI-Inc/skills & adal-cli | skills: `.adal/skills` (u: `.adal/skills`) | 补齐一手链接 |
| 2 | `agents-md` | 开放标准官方文档 | https://agents.md/ | AGENTS.md 开放标准规范 | file: `./AGENTS.md` | 通过 |
| 3 | `agy (antigravity-cli)` | 实装CLI + 官方文档一手核验 | https://antigravity.google/docs/customization-discovery.md | 实装 1.6.6 + 官方 customization-discovery.md 路径表 | agents: `.agents/agents` (u: `.gemini/config/agents`); rules: `.agents/rules` (u: `.gemini/config/rules`); skills: `.agents/skills` (u: `.gemini/config/skills`); workflows: `.agents/workflows` | 已补齐 `agents` |
| 4 | `aiassistant` | 闭源/官方文档一手核验 | https://www.jetbrains.com/help/ai-assistant/2026.1/configure-project-rules.html | JetBrains 2026.1 官方文档 | rules: `.aiassistant/rules`; skills: `.agents/skills` (u: `.agents/skills`) | 通过 |
| 5 | `aider` | 一手源码 + 实装CLI核验 | https://github.com/Aider-AI/aider | 实装 0.86.2 + `aider/website/docs/usage/conventions.md` 仅支持 `CONVENTIONS.md`，无 `.aider/skills` | md: `./CONVENTIONS.md` | 已移除虚假 `aider-skills` |
| 6 | `aider-desk` | 一手源码核验 | https://github.com/hotovo/aider-desk | `src/main/constants.ts:26-40` (`AIDER_DESK_DIR`, `AIDER_DESK_HOME_DIR`) | agents/commands/rules/skills: `.aider-desk/*` (u: `.aider-desk/*`) | 通过 |
| 7 | `amp` | 实装包 + 官方文档一手核验 | https://ampcode.com/manual | `@sourcegraph/amp@0.0.1798675260` + ampcode.com/manual | md: `.` (u: `.config/amp`); skills: `.agents/skills` (u: `.config/agents/skills`) | 通过 |
| 8 | `android-studio` | 闭源/官方文档一手核验 | https://developer.android.com/studio/gemini/skills | Android Developers 官方文档（2026-11-05 更新），明确 `.agents/skills` 与 `.android-studio/skills` | skills: `.android-studio/skills` (u: `.android-studio/skills`) | 通过 |
| 9 | `augment` | 一手安装包源码核验 | https://www.augmentcode.com | `@augmentcode/auggie@1.3.1` 解包 `auggie-v2.mjs` & `extensions/migration/index.js` | agents/commands/rules/skills: `.augment/*` (u: `.augment/*`) | 已补全显式 `userTargetDir` |
| 10 | `autohand-code` | 一手源码核验 | https://github.com/autohandai/code-cli | `src/skills/types.ts:23-24` (`~/.autohand/skills` & `<cwd>/.autohand/skills`) | skills: `.autohand/skills` (u: `.autohand/skills`) | 已修正路径（原 `.agents/skills`） |
| 11 | `bb` | 一手源码核验 | https://github.com/get-bb/bb | `docs/configuration.md` & `bb-guide-agent-configuration.md` (`.bb/AGENTS.md`, `~/.bb/AGENTS.md`, `.bb/skills`) | md: `.bb` (u: `.bb`); skills: `.bb/skills` (u: `.bb/skills`) | 补齐一手链接 |
| 12 | `bob` | 闭源/官方文档一手核验 | https://bob.ibm.com/docs/ide/features/skills | IBM Bob 官方文档 (`rules`, `skills`, `slash-commands`) | commands/rules/skills: `.bob/*` (u: `.bob/*`) | 补齐一手链接 |
| 13 | `claude` | 一手安装包源码 + 官方文档 | https://code.claude.com/docs/en/workflows | `@anthropic-ai/claude-code` `sdk-tools.d.ts` (`.claude/workflows/`) + 官方文档 | agents/commands/rules/skills/workflows: `.claude/*`; md: `.claude` | 通过 |
| 14 | `cline` | 一手源码核验 | https://github.com/cline/cline | `cline/cline` 源码 + `docs.cline.bot` | agents: `.cline/agents`; commands: `.clinerules/workflows`; rules: `.clinerules`; skills: `.cline/skills` | 通过 |
| 15 | `codearts-agent` | 闭源/官方文档一手核验 | https://support.huaweicloud.com/intl/en-us/usermanual-cli/codeartsagent_cli_0019.html | 华为云官方 CLI 文档明确 `<project>/.codeartsdoer/skills` 与 `~/.codeartsdoer/skills` | skills: `.codeartsdoer/skills` (u: `.codeartsdoer/skills`) | 补齐一手链接 |
| 16 | `codebuddy` | 闭源/官方文档一手核验 | https://copilot.tencent.com/ | 腾讯云 CodeBuddy 官方文档 (`cnb.cool/codebuddy/codebuddy-code`) | agents/commands/md/rules/skills/workflows: `.codebuddy/*` | 通过 |
| 17 | `codebuff` | 闭源/官方文档一手核验 | https://www.codebuff.com/docs/tips/knowledge-files | Codebuff 官方文档 (`knowledge-files`) | md: `.` | 通过 |
| 18 | `codewhale` | 一手源码核验 | https://github.com/codewhale-hq/Codewhale | `docs/SKILLS.md:41-42` (`<workspace>/.codewhale/skills/`, `~/.codewhale/skills/`) | agents/commands/skills: `.codewhale/*` (u: `.codewhale/*`); md: `.` (u: `.codewhale`) | 补齐一手链接 |
| 19 | `codex` | 一手源码核验 | https://github.com/openai/codex | `codex-rs/core/src/agents_md.rs:49`, `docs/skills.md`, `docs/agents_md.md` | agents/md/prompts/rules: `.codex/*`; skills: `.agents/skills` | 通过 |
| 20 | `command-code` | 一手安装包源码核验 | https://www.npmjs.com/package/command-code | `command-code@1.100.4` 解包 `dist/bundled/` & `CHANGELOG.md` | agents/commands/skills: `.commandcode/*` (u: `.commandcode/*`); md: `.` (u: `.commandcode`) | 通过 |
| 21 | `continue` | 一手源码核验 | https://github.com/continuedev/continue | `core/config/loadLocalAssistants.vitest.ts:276` (`.continue/agents/`) + 官方文档 | agents/prompts/rules/skills: `.continue/*` | 通过 |
| 22 | `copilot` | 闭源/官方文档一手核验 | https://docs.github.com/copilot | GitHub Copilot 官方文档 | agents/instructions/prompts/skills: `.github/*` | 通过 |
| 23 | `copilot-cli` | 闭源/官方文档一手核验 | https://docs.github.com/copilot/concepts/agents/about-agent-skills | GitHub Copilot CLI 官方文档 | agents: `.github/agents` (u: `.copilot/agents`); skills: `.github/skills` (u: `.copilot/skills`) | 通过 |
| 24 | `cortex-code` | 闭源/官方文档一手核验 | https://docs.snowflake.com/en/user-guide/cortex-code/extensibility | Snowflake 官方文档明确 `.cortex/skills/` 与 `~/.snowflake/cortex/skills/` | agents: `.cortex/agents` (u: `.snowflake/cortex/agents`); md: `.`; skills: `.cortex/skills` (u: `.snowflake/cortex/skills`) | 通过 |
| 25 | `crush` | 一手源码核验 | https://github.com/charmbracelet/crush | `internal/skills/trusted_test.go:27-31` & `skills_test.go:426` (`.crush/skills`, `~/.config/crush/skills`) | commands/skills: `.crush/*` (u: `.config/crush/*`); md: `.` (u: `.config/crush`) | 通过 |
| 26 | `cursor` | 闭源/官方文档一手核验 | https://cursor.com/docs | Cursor 官方文档 | agents/commands/rules(hybrid)/skills: `.cursor/*` | 通过 |
| 27 | `deepagents` | 一手源码核验 | https://github.com/langchain-ai/deepagents | `libs/deepagents-cli` + LangChain 官方文档 | agents/skills: `.deepagents/*` (u: `.deepagents/agent/*`); md: `.` (u: `.deepagents/agent`) | 通过 |
| 28 | `devin` | 闭源/官方文档一手核验 | https://docs.devin.ai/cli/extensibility/skills/creating-skills | Devin 官方文档明确 `.devin/skills/` 与 `~/.config/devin/skills/` | agents/skills: `.devin/*` (u: `.config/devin/*`); md: `.` | 通过 |
| 29 | `droid (factorydroid)` | 闭源/官方文档一手核验 | https://docs.factory.ai/cli/configuration/skills | Factory 官方文档 (`skills`, `custom-slash-commands`, `custom-droids`) | agents: `.factory/droids`; commands/skills: `.factory/*`; md: `.` (u: `.factory`) | 通过 |
| 30 | `dsh (deepseek)` | 一手源码 + 实装CLI核验 | https://github.com/deepseek-ai/deepseek-harness | 实装 `@deepseek-ai/dsh@0.4.0-rc.2` + `deepseek-harness` 仓库 | md: `.` (u: `.dsh`); skills(hybrid): `.dsh/skills` (u: `.dsh/skills`) | 通过 |
| 31 | `firebender` | 闭源/官方文档一手核验 | https://docs.firebender.com/api-reference/agents | Firebender 官方文档 | skills: `.agents/skills` (u: `.agents/skills`) | 通过 |
| 32 | `forgecode` | 一手源码核验 | https://github.com/antinomyhq/forge | `README.md:348-356` (`.forge/skills`, `~/forge/skills`, `AGENTS.md`, `~/forge/AGENTS.md`) & `crates/forge_services/src/instructions.rs:34` | md: `.` (u: `forge`); skills: `.forge/skills` (u: `forge/skills`) | 已修正 `userTargetDir` 并补齐 `md` |
| 33 | `fx` | 一手源码核验 | https://github.com/vercel-labs/fx | `vercel-labs/fx` `sdk/skills-node.js` & `sdk/wasm-runtime.js` | agents/md/skills: `.fx/*` (u: `.fx/*`) | 补齐一手链接 |
| 34 | `gemini` | 一手源码核验 | https://github.com/google-gemini/gemini-cli | `docs/reference/commands.md:26-27,118-119`, `configuration.md:3053` | agents/commands/md/skills: `.gemini/*` (u: `.gemini/*`) | 已补全显式 `userTargetDir` |
| 35 | `gitlab-duo` | 闭源/官方文档一手核验 | https://docs.gitlab.com/user/duo_agent_platform/customize/agent_skills/ | GitLab 官方文档明确项目级 Skills 目录为 `.agents/skills/` | agents: `.agents/agents`; commands: `.agents/commands` (u: `.gitlab/duo/commands`); rules: `.gitlab/duo`; skills: `.agents/skills` (u: `.agents/skills`) | 已修正 `skills` 路径（原 `.gitlab/duo/skills`） |
| 36 | `goose` | 一手源码核验 | https://github.com/block/goose | `crates/goose/src/recipe/local_recipes.rs:18` (`.goose/recipes`, `~/.config/goose`) | agents/skills: `.goose/*` (u: `.config/goose/*`); commands: `.goose/recipes` (u: `.config/goose/recipes`); rules: `.` (u: `.config/goose`) | 通过 |
| 37 | `grok-build` | 闭源/官方文档一手核验 | https://docs.grok.com/build/agents-window/skills | xAI / SpaceXAI 官方文档明确 `./.grok/skills/` 与 `~/.grok/skills/` | agents/commands/rules/skills: `.grok/*` (u: `.grok/*`); md: `.` (u: `.grok`) | 补齐一手链接 |
| 38 | `hermes` | 一手源码核验 | https://github.com/NousResearch/hermes-agent | NousResearch/hermes-agent 源码 + 官方文档 | md: `.`; skills: `.agents/skills` (u: `.hermes/skills`) | 通过 |
| 39 | `jcode` | 一手源码核验 | https://github.com/1jehuang/jcode | `1jehuang/jcode` 源码 (`.jcode/skills`) | skills: `.jcode/skills` (u: `.jcode/skills`) | 补齐一手链接 |
| 40 | `junie` | 闭源/官方文档一手核验 | https://www.jetbrains.com/help/junie | JetBrains Junie 官方文档 | agents/commands/rules/skills: `.junie/*` | 通过 |
| 41 | `kilo` | 一手源码核验 | https://github.com/Kilo-Org/kilocode | `Kilo-Org/kilocode` 源码 + `kilocode.ai/docs` | agents/commands/skills: `.kilo/*` (u: `.config/kilo/*`); md: `.` (u: `.config/kilo`) | 通过 |
| 42 | `kimchi` | 一手源码 + 官方文档核验 | https://github.com/getkimchi/kimchi | `getkimchi/kimchi` + `kimchi.dev/docs/docs/coding-skills` | skills: `.agents/skills` (u: `.agents/skills`) | 补齐一手链接 |
| 43 | `kimi` | 一手源码 + 实装CLI核验 | https://github.com/MoonshotAI/kimi-cli | 实装 1.52.0 + `docs/en/release-notes/changelog.md:91,102` (`.kimi/skills`, `AGENTS.md`) | agents/skills: `.kimi/*` (u: `.kimi/*`); md: `.` (u: `.kimi`) | 通过 |
| 44 | `kiro` | 闭源/官方文档一手核验 | https://kiro.dev/docs/steering/ | Kiro 官方文档 (`steering/` & `skills/`) 明确 `.kiro/steering/`、`~/.kiro/steering/`、`.kiro/skills/`、`~/.kiro/skills/` | agents/prompts/skills: `.kiro/*` (u: `.kiro/*`); rules: `.kiro/steering` (u: `.kiro/steering`) | 通过 |
| 45 | `kode` | 一手源码核验 | https://github.com/shareAI-lab/Kode | `README.zh-CN.md:27,286` (`.kode/skills`, `~/.kode/skills`, `AGENTS.md`) | md: `.`; skills: `.kode/skills` (u: `.kode/skills`) | 已补齐 `md` + 一手链接 |
| 46 | `letta-code` | 一手安装包源码核验 | https://www.npmjs.com/package/@letta-ai/letta-code | `@letta-ai/letta-code` 解包 `letta.js` (`AGENTS_DIR = ".letta/agents"`) & `SKILL.md` (`~/.letta/skills/`) | agents/skills: `.letta/*` (u: `.letta/*`) | 通过 |
| 47 | `lingma` | 闭源/官方文档一手核验 | https://help.aliyun.com/zh/lingma/user-guide/skills | 阿里云通义灵码官方文档 | skills: `.lingma/skills` (u: `.lingma/skills`) | 通过 |
| 48 | `mcpjam` | 闭源/官方文档一手核验 | https://docs.mcpjam.com/inspector/skills | MCPJam 官方 Inspector Skills 文档 | skills: `.agents/skills` (u: `.agents/skills`) | 补齐一手链接 |
| 49 | `mimocode` | 一手源码 + 实装CLI核验 | https://github.com/XiaomiMiMo/MiMo-Code | 实装 0.38.9 + `README.zh.md:242,299,418` (`.mimocode/skills`, `~/.config/mimocode/skills`) | agents/commands/skills: `.mimocode/*` (u: `.config/mimocode/*`); md: `.` (u: `.config/mimocode`) | 通过 |
| 50 | `minimax-code` | 一手源码核验 | https://github.com/MiniMax-AI/minimax-code | `MiniMax-AI/minimax-code` 仓库 (`.agents/skills`) | skills: `.agents/skills` (u: `.agents/skills`) | 补齐一手链接 |
| 51 | `mistral-vibe` | 一手源码 + 实装CLI核验 | https://github.com/mistralai/mistral-vibe | 实装 3.2.10 + `mistralai/mistral-vibe` 仓库 | agents/prompts/skills: `.vibe/*` (u: `.vibe/*`) | 通过 |
| 52 | `musecode` | 闭源/官方文档一手核验 | https://meta-models.github.io/muse-code-sdk/next/guides/extend/ | Meta Muse Code 官方文档明确 `<repo>/.agents/skills/` 与 `~/.config/muse/skills/` | agents: `.agents/agents` (u: `.config/muse/agents`); md: `.`; skills: `.agents/skills` (u: `.config/muse/skills`) | 补齐一手链接 |
| 53 | `mux` | 闭源/官方文档一手核验 | https://mux.coder.com/agents/agent-skills | Coder Mux 官方文档（已更名为 Xum，保留 `.agents/skills` 与 `.mux/skills` 只读兼容） | skills: `.agents/skills` (u: `.agents/skills`) | 补齐一手链接 |
| 54 | `neovate` | 一手源码核验 | https://github.com/neovateai/neovate-code | `neovateai/neovate-code` 源码 | skills: `.neovate/skills` (u: `.neovate/skills`) | 补齐一手链接 |
| 55 | `ona` | 闭源/官方文档一手核验 | https://ona.com/docs/ona/skills | Ona 官方文档 | skills: `.agents/skills` (u: `.ona/skills`) | 补齐一手链接 |
| 56 | `openbitfun` | 一手源码核验 | https://github.com/openBitFun/OpenBitFun | `openBitFun/OpenBitFun` Rust 仓库 | agents/skills: `.openbitfun/*` (u: `.openbitfun/*`) | 补齐一手链接 |
| 57 | `openclaw` | 一手源码核验 | https://github.com/openclaw/openclaw | `docs/tools/skills.md` (`<workspace>/skills`, `~/.openclaw/skills`) | md: `.` (u: `.openclaw/workspace`); skills: `.agents/skills` (u: `.openclaw/skills`) | 通过 |
| 58 | `opencode` | 一手源码核验 | https://github.com/anomalyco/opencode | `AGENTS.md:52,208` (`.opencode/skills`, `~/.config/opencode/`) | agents/commands/rules/skills/tools: `.opencode/*` (u: `.config/opencode/*`); md: `.` (u: `.config/opencode`) | 通过 |
| 59 | `openhands` | 一手源码核验 | https://github.com/All-Hands-AI/OpenHands | `All-Hands-AI/OpenHands` + `docs.openhands.dev/overview/skills` | agents: `.openhands/agents`; rules: `.openhands/skills/rules`; skills: `.agents/skills` (u: `.agents/skills`) | 通过 |
| 60 | `pi` | 一手安装包源码核验 | https://github.com/earendil-works/pi | `@earendil-works/pi-coding-agent` 解包 `CHANGELOG.md` (`~/.pi/agent/AGENTS.md`, `~/.pi/agent/skills/`) | md: `.` (u: `.pi/agent`); prompts/skills: `.pi/*` (u: `.pi/agent/*`) | 通过 |
| 61 | `pochi` | 一手源码 + 官方文档核验 | https://docs.getpochi.com/skills/ | `TabbyML/pochi` Issue #1349 + 官方文档 | skills: `.agents/skills` (u: `.agents/skills`) | 补齐一手链接 |
| 62 | `pool` | 闭源/官方文档一手核验 | https://docs.poolside.ai/skills | Poolside 官方文档明确 `.poolside/skills/` 与 `~/.config/poolside/skills/` | skills: `.poolside/skills` (u: `.config/poolside/skills`) | 补齐一手链接 |
| 63 | `qoder` | 一手安装包源码 + 官方文档 | https://docs.qoder.com/qoder/skills | `@qoder-ai/qodercli@1.2.8` 解包 `qoder-worker-runtime.mjs` + `docs.qoder.com` | agents/commands/rules/skills: `.qoder/*` (u: `.qoder/*`); md: `.` (u: `.qoder`) | 通过 |
| 64 | `qoder-cn` | 闭源/官方文档一手核验 | https://docs.qoder.com/qoder/skills | Qoder 国内版用户目录 `~/.qoder-cn/*` | agents/commands/rules/skills: `.qoder/*` (u: `.qoder-cn/*`); md: `.` (u: `.qoder-cn`) | 通过 |
| 65 | `qwen` | 一手源码核验 | https://github.com/QwenLM/qwen-code | `QwenLM/qwen-code` 仓库 | agents/commands/rules/skills/workflows: `.qwen/*`; md: `.` (u: `.qwen`) | 通过 |
| 66 | `reasonix` | 一手源码核验 | https://github.com/esengine/DeepSeek-Reasonix | `reasonix.example.toml:198-199` & `docs/GUIDE.md:1778,1826` (`.reasonix/skills`, `.reasonix/commands`, `AGENTS.md`) | commands/skills: `.reasonix/*` (u: `.reasonix/*`); md: `.` (u: `.reasonix`) | 补齐一手链接 |
| 67 | `replit` | 闭源/官方文档一手核验 | https://docs.replit.com/features/agent/skills | Replit 官方文档明确 `/.agents/skills` 与 `replit.md` | md: `.`; skills: `.agents/skills` | 通过 |
| 68 | `roo` | 一手源码核验 | https://github.com/RooCodeInc/Roo-Code | `src/services/skills/SkillsManager.ts:40-41,590-591` (`.roo/skills`, `.agents/skills`) | commands/rules/skills: `.roo/*` (u: `.roo/*`); md: `.` | 通过 |
| 69 | `rovodev` | 闭源/官方文档一手核验 | https://support.atlassian.com/rovo/docs/extend-rovo-dev-cli-with-agent-skills/ | Atlassian 官方文档明确 `.rovodev/skills/` 与 `~/.rovodev/skills/` | agents/commands/skills: `.rovodev/*` (u: `.rovodev/*`); md: `.` (u: `.rovodev`) | 已移除重复的 `rovo` |
| 70 | `tabnine` | 闭源/官方文档一手核验 | https://docs.tabnine.com/main/getting-started/tabnine-cli/features/agent-skills | Tabnine 官方文档明确 `.tabnine/agent/skills/` 与 `~/.tabnine/agent/skills/` | agents/commands/skills: `.tabnine/agent/*` (u: `.tabnine/agent/*`); md: `.` (u: `.tabnine/agent`) | 通过 |
| 71 | `takt` | 一手源码核验 | https://github.com/nrslib/takt | `docs/faceted-prompting.md` (`.takt/facets/<type>/`, `~/.takt/facets/<type>/`) | agents: `.takt/facets/personas`; commands: `.takt/facets/instructions`; skills: `.takt/facets/knowledge` (u: `~/.takt/facets/*`) | 补齐一手链接 |
| 72 | `theia` | 一手源码核验 | https://github.com/eclipse-theia/theia | `packages/ai-ide/src/browser/template-preference-contribution.ts:128`, `agents-md-agent.ts:37`, `skill-file-functions.ts:94` | agents: `.agents/agents`; commands: `.prompts`; md: `.`; skills: `.agents/skills` (u: `.agents/skills`) | 通过 |
| 73 | `trae` | 闭源/官方文档一手核验 | https://docs.trae.ai/ide/skills | TRAE 国际版官方文档 | agents/commands/rules/skills: `.trae/*`; md: `.` | 通过 |
| 74 | `trae-cn` | 闭源/官方文档一手核验 | https://docs.trae.cn/ide/skills | TRAE CN 官方文档 (`ide/skills` & `ide/rules`) 明确 `~/.trae-cn/skills` 与 `~/.trae-cn/user_rules` | rules: `.trae/rules` (u: `.trae-cn/user_rules`); skills: `.trae/skills` (u: `.trae-cn/skills`) | 已补齐 `rules` |
| 75 | `warp` | 闭源/官方文档一手核验 | https://docs.warp.dev/agents/capabilities/skills/ | Warp 官方文档明确 `.agents/skills/`（推荐）与 `.warp/skills/` | md: `.`; skills: `.agents/skills` | 通过 |
| 76 | `windsurf` | 闭源/官方文档一手核验 | https://docs.windsurf.com/windsurf/cascade/skills | Windsurf 官方文档 | commands: `.windsurf/workflows` (u: `.codeium/windsurf/global_workflows`); rules: `.windsurf/rules` (u: `.codeium/windsurf/memories`); skills: `.windsurf/skills` (u: `.codeium/windsurf/skills`) | 通过 |
| 77 | `workbuddy` | 闭源/官方文档一手核验 | https://cloud.tencent.com/document/product/1831/137020 | 腾讯云 WorkBuddy Enterprise 官方文档 | skills: `.workbuddy/skills` | 通过 |
| 78 | `xum` | 一手源码核验 | https://github.com/coder/xum | `docs/reference/mux-compatibility.mdx:19,54` (`.xum/`, `~/.xum/`) | agents/md/skills: `.xum/*` (u: `.xum/*`) | 补齐一手链接 |
| 79 | `zcode` | 一手源码核验 | https://github.com/zai-org/ZCode | `apps/zcode-cli/docs/usage/08-skills.md` (`.zcode/skills`, `.agents/skills`) | agents/commands/skills/workflows: `.zcode/*` (u: `.zcode/*`); md: `.` (u: `.zcode`) | 补齐一手链接 |
| 80 | `zed` | 一手源码核验 | https://github.com/zed-industries/zed | `docs/src/ai/rules.md:34-35` (`~/.agents/skills/`, `~/.config/zed/AGENTS.md`) & `tool-permissions.md:157` | md: `.` (u: `.config/zed`); skills: `.agents/skills` (u: `.agents/skills`) | 已补全 `skills` 的 `userTargetDir` |
| 81 | `zencoder` | 闭源/官方文档一手核验 | https://docs.zencoder.ai/features/skills | Zencoder 官方文档明确 `.agents/skills/` 与 `~/.agents/skills/` | skills: `.agents/skills` (u: `.agents/skills`) | 通过 |
| 82 | `zenflow` | 闭源/官方文档一手核验 | https://docs.zencoder.ai/zenflow/skills | Zencoder Zenflow 官方文档明确 `.agents/skills/` 与 `~/.agents/skills/` | skills: `.agents/skills` (u: `.agents/skills`) | 补齐一手链接 |
| 83 | `zero` | 一手源码核验 | https://github.com/Gitlawb/zero | `docs/EXTENDING.md` (`./AGENTS.md`, `~/.config/zero/ZERO.md`, `.zero/specialists`) | agents: `.zero/specialists`; md: `.` (u: `.config/zero`); skills: `.agents/skills` (u: `.local/share/zero/skills`) | 已补全 `md` 的 `userTargetDir` + 一手链接 |
| 84 | `zoocode` | 一手源码核验 | https://github.com/Zoo-Code-Org/Zoo-Code | `src/package.nls.json:47` 证实 Roo Code 分支确实使用 `.roo/rules/`、`.roo/skills/`、`.roo/commands/` | commands/rules/skills: `.roo/*` (u: `.roo/*`); md: `.` | 通过 |

### 已移除条目（透明记录）
| 工具 | 原路径 | 移除原因 |
| :--- | :--- | :--- |
| `codemaker` | `.codemaker/skills` | 核查 `https://docs.codemaker.ai/documentation` 全站无任何 `.codemaker/skills` 或 Agent Skills 说明，系二手清单未核实项 |
| `rovo` | `.rovodev/*` (u: `.rovo/*`) | 与 `rovodev` 重复且虚构 `~/.rovo/*` 全局目录；Atlassian 官方文档仅存在 `.rovodev/*` 与 `~/.rovodev/*` |
| `aider-skills`（适配器） | `.aider/skills` | `Aider-AI/aider` 源码与实装 `0.86.2` 仅支持 `CONVENTIONS.md`，无原生 `.aider/skills` 加载器 |
