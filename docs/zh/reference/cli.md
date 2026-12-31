---
outline: [2, 3]
---

# CLI 命令

## 命令结构

每条命令都显式指定目标工具和子类型，不再有自动猜测模式。以下三种写法可以到达同一个条目：

```bash
ais cursor rules add react        # 一个工具，一个子类型
ais rules add react --tools cursor,claude   # 一个子类型，同时作用于多个工具
ais rules add react --all         # 所有带 rules 适配器的工具
```

`ais ls` 用于列出仓库（`ais list` 同样可用）。没有顶层的 `add`/`remove` 命令——始终需要指定工具、广播命令组，或者两者都指定。


## 协议参考表（由 `spec/cli.json` 自动生成）

### 全局选项

<!-- AUTO-GENERATED:CLI_GLOBAL_OPTIONS_ZH START -->
| 选项 | 说明 |
|---|---|
| `-v, --version` | 显示当前版本号 |
| `-t, --target <repoName>` | 指定目标规则仓库（名称或 URL） |
| `--no-input` | 禁用交互式提示，需要输入时立即以退出码 2 失败 |
| `--non-interactive` | --no-input 的别名 |
| `-y, --yes` | 对非破坏性确认提示自动回答 yes |
| `--json` | 向 stdout 输出机器可读的 JSON（隐含 --no-input） |
| `--allow-plugins` | 允许加载项目 ai-rules-sync.json 中声明的插件 |
| `--no-plugins` | 本次命令禁用所有插件加载 |
<!-- AUTO-GENERATED:CLI_GLOBAL_OPTIONS_ZH END -->

### 顶层命令一览

<!-- AUTO-GENERATED:CLI_COMMANDS_ZH START -->
| 命令 | 子命令 | `--json` | `--dry-run` | 说明 |
|---|---|:---:|:---:|---|
| `ais add-all` | — | ✅ | ✅ | 从规则仓库发现并批量安装所有配置条目 |
| `ais agents` | `add`, `add-all`, `list`, `remove` | — | — | 跨工具广播操作 agents 资产 |
| `ais check` | — | ✅ | — | 检查已同步条目的更新状态 |
| `ais commands` | `add`, `add-all`, `list`, `remove` | — | — | 跨工具广播操作 commands 资产 |
| `ais completion` | `install` | — | — | 生成或安装 Shell 自动补全脚本 |
| `ais config` | `profile`, `repo`, `user` | — | — | 管理全局配置、规则仓库、源目录与命名工具 Profile |
| `ais doctor` | — | ✅ | — | 诊断符号链接、硬链接、受控副本和配置健康状态 |
| `ais env` | — | ✅ | — | 显示运行环境、配置路径与调试信息 |
| `ais git` | — | — | — | 在当前激活的规则仓库中执行 Git 命令 |
| `ais import` | — | ✅ | ✅ | 将项目中的本地资产导入规则仓库并转为受控链接 |
| `ais init` | — | ✅ | ✅ | 初始化新的规则仓库或项目配置 |
| `ais install` | — | ✅ | ✅ | 根据项目或用户配置安装全部受控条目 |
| `ais list`（`ls`） | — | ✅ | — | 列出规则仓库中的可用条目或当前配置条目 |
| `ais md` | `add`, `add-all`, `list`, `remove` | — | — | 跨工具广播操作指令 Markdown（AGENTS.md / CLAUDE.md 等）资产 |
| `ais plugin` | `list`, `trust`, `untrust` | — | — | 查看、信任或取消信任 ESM 插件 |
| `ais prompts` | `add`, `add-all`, `list`, `remove` | — | — | 跨工具广播操作 prompts 资产 |
| `ais rules` | `add`, `add-all`, `list`, `remove` | — | — | 跨工具广播操作 rules 资产 |
| `ais schema` | `config` | ✅ | — | 输出机器可读的 CLI 命令树、退出码或配置 JSON Schema |
| `ais search` | — | ✅ | — | 在规则仓库中按关键字搜索可用资产 |
| `ais skill` | — | ✅ | ✅ | 输出或安装供 AI Agent 使用的内置 ais SKILL.md |
| `ais skills` | `add`, `add-all`, `list`, `remove` | — | — | 跨工具广播操作 skills 资产 |
| `ais status` | — | ✅ | — | 查看当前仓库、链接状态与配置摘要 |
| `ais update` | — | ✅ | ✅ | 拉取规则仓库更新并重新同步受控条目 |
| `ais use` | — | ✅ | ✅ | 设置或切换当前默认规则仓库（URL 或本地路径） |
<!-- AUTO-GENERATED:CLI_COMMANDS_ZH END -->

## 全局命令

### `ais use <repo>`

设置当前（默认）规则仓库。

```bash
ais use https://github.com/org/rules.git    # 远程 URL
ais use ~/my-rules-repo                      # 本地路径
ais use company-rules                        # 按名称
```

### `ais ls`

列出所有注册的仓库。

```bash
ais ls
ais ls --json
```

### `ais install`

从配置文件安装所有条目（默认项目作用域）。

```bash
ais install                 # 项目条目（来自 ai-rules-sync.json）
ais install -g              # 用户条目（来自 ~/.config/ai-rules-sync/user.json）
ais install --json
```

`-g, --global`（别名 `-u, --user`）切换到用户作用域——不再有单独的 `ais user install` 命令。

### `ais init [name]`

初始化一个规则仓库模板。

```bash
ais init
ais init my-rules-repo
ais init --force                 # 覆盖已有的 ai-rules-sync.json
ais init --no-dirs               # 不创建默认源目录
ais init --only cursor copilot   # 仅包含指定工具
ais init --exclude codex         # 排除指定工具
ais init --json
```

多个工具共用的子类型（skills、agents、rules、commands、prompts）会合并成一条 `sourceDir` 通配符条目（`"*"`），而不是每个工具一行；各工具专属的文件子类型（md、instructions 等）因内容因工具而异，仍会逐条列出。

### `ais update`

拉取仓库更新并重新安装条目。

```bash
ais update
ais update --user
ais update --dry-run
ais update --json
```

### `ais check`

检查仓库是否落后于上游。

```bash
ais check
ais check --user
ais check --json
```

### `ais doctor`

校验每个已配置条目是否真的对应一个健康的符号链接——只读，不做任何修改，也不会克隆仓库。每条会报告为 `ok`（正常）、`missing`（目标路径上什么都没有）、`conflict`（本该是符号链接的位置放了一个真实文件/目录）或 `stale`（符号链接指向的不是当前仓库源，或者源仓库本地不可用、无法校验）。只要有条目需要处理就以非零状态退出，可以直接接入 CI。

```bash
ais doctor
ais doctor --user             # 同时检查用户作用域的条目
ais doctor --remote           # 同时拉取并检查仓库能否恢复
ais doctor --remote --no-fetch
ais doctor --json
```

`missing` → 运行 `ais install`（用户条目用 `ais install -g`）重新链接。`conflict` 需要手动处理——AIS 不会覆盖真实文件。`stale` 通常意味着仓库自条目添加后有了变动；用 `ais update` 刷新即可。

### `ais status`

显示项目状态（仓库、符号链接、配置文件）。

```bash
ais status
ais status --user                 # 包含用户配置状态和兼容性警告
ais status -t company-rules       # 不切换 currentRepo，直接查看指定仓库
ais status --json

ais env                            # 版本、可执行文件、配置路径、构建身份和当前仓库
ais env --json
```

### `ais search [query]`

搜索仓库中可用的条目。

```bash
ais search react
ais search --tools claude,cursor
ais search --configured           # 仅显示已在项目配置中的条目
ais search --unconfigured         # 仅显示尚未配置的条目
ais search --by-adapter           # 展开默认的资产聚合视图
ais search --json
```

### `ais add-all`

从当前仓库发现并安装所有条目。

```bash
ais add-all
ais add-all --dry-run             # 仅预览，不安装
ais add-all --tools cursor,copilot # 按工具筛选（未知名称会报错退出）
ais add-all --interactive         # 逐条确认
ais add-all --force               # 覆盖已有
ais add-all --skip-existing       # 跳过已在配置中的条目
ais add-all -l                    # 保存到 ai-rules-sync.local.json
ais add-all --quiet               # 最小化输出
```

传给 `--tools` 的未知名称会以非零状态退出并列出受支持的工具，而不再是静默跳过。

### `ais import <name>`

将项目里已有的文件或目录导入仓库，自动识别工具与子类型。

```bash
ais import my-rule
ais import my-rule --dry-run
ais import my-rule --push
```

当你不知道（或不想指定）具体工具时，优先用这个命令；如果明确是哪个工具，改用 `ais <tool> import` 或 `ais <tool> <subtype> import`。

## 工具命令

已注册的 30+ 个工具都遵循同一套命令形态，由适配器注册表自动生成：`ais <tool> <subtype> add/remove/install/add-all/import`，此外还有作用于该工具全部子类型的 `ais <tool> install/add-all/import`。

```bash
ais cursor rules add react              # 添加一条 Cursor 规则
ais cursor rules add react my-alias -d dir  # 带别名和自定义目标目录
ais cursor rules remove react           # （别名：rm）
ais claude skills add code-review       # 添加一个 Claude skill
ais copilot instructions add coding-style
ais cursor install                      # 安装 Cursor 的全部条目（所有子类型）
ais cursor add-all                      # 从仓库添加 Cursor 的全部条目
ais cursor import my-rule               # 从项目导入到仓库（自动识别子类型）
ais cursor rules import my-rule         # 同上，显式指定子类型
```

::: tip
`ais <tool> add`/`ais <tool> remove`（不带子类型）是隐藏命令，仅用于让旧教程运行失败时给出替代命令，而不是报「unknown command」——它们只打印替代命令并以非零状态退出，不会写入任何内容。请始终指定子类型：用 `ais cursor rules add x`，而不是 `ais cursor add x`。
:::

**工具与子类型**（以下为代表性示例，完整的 30+ 工具列表见[支持的工具](/zh/reference/supported-tools)）：

| 工具 | 子类型（A–Z） | 示例 |
|------|--------------|------|
| `agents-md` | file | `ais agents-md file add .` |
| `claude` | agents, md, rules, skills | `ais claude md add CLAUDE --user` |
| `cline` | agents, commands, rules, skills | `ais cline rules add x` |
| `codex` | agents, md, rules, skills | `ais codex md add AGENTS` |
| `copilot` | agents, instructions, prompts, skills | `ais copilot instructions add x` |
| `cursor` | agents, commands, rules, skills | `ais cursor rules add react` |
| `gemini` | agents, commands, md, skills | `ais gemini md add GEMINI` |
| `opencode` | agents, commands, rules, skills, tools | `ais opencode skills add x` |
| `trae` | agents, commands, rules, skills | `ais trae rules add x` |
| `warp` | skills | `ais warp skills add x` |
| `windsurf` | commands, rules, skills | `ais windsurf rules add x` |

所有工具都是同一套命令形态：`ais <tool> <subtype> add <name> [alias]`。

**`add` 选项：** `-l` 本地、`-u` 用户作用域、`-d` 目标目录（`-t` 用于选择来源仓库，跨工具通用）。
**`remove` 选项：** `-u` 用户作用域、`--dry-run`。
**`install`/`add-all` 选项：** 见各命令的 `--help`；它们与全局 `ais install`/`ais add-all` 的参数一致，只是作用范围限定在该工具上。

## 广播命令组

一条命令把同一个条目推送到多个工具，不用对每个工具重复敲一遍 `ais <tool> <subtype> add`。每个共享子类型对应一个命令组：`skills`、`agents`、`rules`、`commands`、`md`（包含 AGENTS.md）、`prompts`。

```bash
ais skills add my-skill --tools claude,cursor,codex
ais skills add my-skill --all               # 所有带 skills 适配器的工具
ais skills add my-skill --profile personal --global
ais skills add a,b,c --tools claude,cursor  # <name> 逗号分隔即可一次添加多个
ais skills remove my-skill --tools claude   # 别名：rm
ais skills remove a,b,c --tools claude      # remove 同样支持逗号分隔的多个名称
ais skills list                             # 查看每个工具的配置情况
ais skills add my-skill --all --dry-run     # 预览：will-add / skip: not-in-repo / skip: already-configured
ais skills add-all --tools claude,cursor    # 发现仓库里所有 skill 并添加到每个列出的工具
ais skills add-all --all --dry-run          # 预览 add-all，不实际安装
```

```bash
ais agents add reviewer --all
ais rules add style-guide --tools cursor,windsurf
ais commands add deploy --all
ais md add AGENTS.md --tools agents-md,claude
ais prompts add release-notes --tools copilot
```

每个 `<group> add/remove/list` 必须在 `--tools <list>`（逗号分隔，可重复传）、`--all`、`--profile <name>` 中选择一个，并可使用表示用户作用域的 `-g/--global`（别名 `-u/--user`）和 `--json`。`add` 和 `remove` 还都支持用逗号分隔多个条目名称/别名一次处理多个——`add` 的可选 alias 参数只在只给一个名称时才生效。`add` 还额外支持 `-l/--local`、`--dry-run` 和 `--strict`（某个工具在仓库中没有匹配条目时直接报错退出，而不是只警告）。

`<group> add-all` 会发现仓库里该子类型下的所有条目，把每个尚未配置过的条目添加到每个目标工具——是单工具 `ais <tool> add-all` 在广播命令组层面的对应版本。它接受同样的 `--tools`/`--all`、`-g/--global`、`-l/--local`、`--dry-run`、`--json`，外加 `-f/--force` 用于重新添加已经配置过的条目。

无法识别的 `--tools` 名称会给出「你是不是想输入」的建议；如果某个工具在该组里没有对应适配器、但存在已知的等价物（例如 Copilot 用 `instructions` 对应 `rules` 组），会直接提示对应的替代命令，而不是悄无声息地什么都不做。如果目标位置已经存在一个真实的、非符号链接的文件或目录，`add` 会拒绝覆盖它，报告 `skip: conflict`，而不是谎称成功。

全局安装会打印每个真实目标路径，并提醒重启活跃的 Agent 会话。如果源是本地路径、含未提交改动、没有 upstream 或领先 upstream，AIS 也会警告新机器暂时无法复现该资产。

## 其他命令

### `ais git <command>`

在仓库中运行 git 命令。

```bash
ais git status
ais git pull
ais git push
ais git log --oneline
ais git status -t company-rules
```

### `ais completion [shell]`

输出或安装 shell 的 Tab 补全（bash、zsh、fish）。

```bash
ais completion install            # 自动检测 shell 并安装
ais completion install --force    # 强制重新安装
ais completion bash               # 仅输出脚本（用于手动安装）
```

### `ais config`

管理配置。

```bash
# 仓库源目录（覆盖 AIS 在仓库中查找条目的位置）
ais config repo set-source <repo> <tool.subtype> <path>
# 示例：ais config repo set-source my-repo cursor.rules custom/rules
ais config repo show <repo>
ais config repo clear-source <repo> [tool.subtype]   # 省略 subtype 则清除全部
ais config repo list            # 与 ais ls 相同
ais config repo remove <repo> --dry-run
ais config repo remove <repo>   # 只删配置，绝不删除本地仓库
ais config repo prune --dry-run # 缺失、临时和重复的仓库配置
ais config repo prune

# 广播命令使用的具名工具 profile
ais config profile set personal --tools claude,pi,codex
ais config profile list
ais config profile remove personal

# 用户配置路径
ais config user show
ais config user set <path>
ais config user reset
```


### `ais plugin`

查看与管理 ESM 插件及持久化信任列表（`~/.ais/trusted-plugins.json`）。

```bash
ais plugin list --json
ais plugin trust ./ais-acme-plugin.mjs
ais plugin untrust ./ais-acme-plugin.mjs
ais --allow-plugins install
ais --no-plugins status --json
```

详见 [ESM 插件系统指南](/zh/guide/plugins)。

## AI Agent 与非交互使用

完整实践指南见 [AI Agent 与自动化](/zh/guide/ai-agents)。

`ais` 为 AI 编程 Agent 与 CI 流水线提供原生非交互支持：

- **全局选项**：
  - `--json`：在 `stdout` 输出合法 JSON（出错时亦然），过程日志自动路由至 `stderr`；隐含 `--no-input`。
  - `--no-input` / `--non-interactive`：禁用所有交互式提示；如 `add-all -i` 在非交互或非 TTY 环境下会立即以退出码 `2`（`NEEDS_INPUT`）失败。当 `CI=true` 或非 TTY 时自动生效。
  - `-y, --yes`：自动确认非破坏性提示。
- **Git 子进程安全**：非交互模式下自动注入 `GIT_TERMINAL_PROMPT=0` 与 `GCM_INTERACTIVE=never`，防止 git 卡在凭据输入。
- **`--dry-run` 与幂等性**：写命令（`add`、`remove`、`install`、`add-all`、`import`、`init`、`use`、`update`、`config repo remove/prune`）均支持 `--dry-run` 并在 `--json` 下输出结构化 `actions` 计划；重复执行 `init` / `add` / `install` 若已处于目标状态则返回 `changed: false` 与退出码 `0`。

### `ais schema [command...]` 与 `ais --help --json`

直接基于 CLI 命令树与适配器注册表输出自描述 JSON Schema：

```bash
ais schema                      # 完整 CLI schema、工具列表（A-Z）、广播组与退出码
ais schema skills add           # 查看单个命令的 schema
ais schema config               # 所有配置文件的 JSON Schema（Draft 2020-12）
ais schema config project       # project | user | global | repo
ais --help --json               # ais schema 的别名
```

### `ais skill`

输出或安装内置 `SKILL.md`，让 AI 编程 Agent 立即掌握安全调用 `ais` 的规范：

```bash
ais skill                               # 输出内置 SKILL.md
ais skill --json                        # 以 JSON 返回路径与内容
ais skill --install ~/.claude/skills/ais
ais skill --install .agents/skills/ais --dry-run --json
```

### 退出码契约

<!-- AUTO-GENERATED:EXIT_CODES_ZH START -->
| 退出码 | 名称 | 含义 |
|---:|---|---|
| `0` | `SUCCESS` | 命令成功（包含幂等 no-op 和成功的 `--dry-run`）。 |
| `1` | `GENERAL_ERROR` | 一般运行时错误，或 `ais doctor` 发现 `missing`/`stale` 条目。 |
| `2` | `INVALID_USAGE` | 参数/选项非法、未知工具或 profile、配置格式/版本不支持，或非交互模式下需要交互输入（`NEEDS_INPUT`）。 |
| `3` | `CONFLICT` | 目标冲突（目标路径存在真实文件/目录、`init` 冲突未加 `--force` 或 `doctor` 冲突）。绝不静默覆盖真实文件。 |
| `4` | `GIT_ERROR` | Git 操作、认证或远端网络失败（非交互模式下自动设置 `GIT_TERMINAL_PROMPT=0`）。 |
<!-- AUTO-GENERATED:EXIT_CODES_ZH END -->

## 从 1.0 之前版本迁移

完整破坏性变更与 JSON 契约变化见 [0.x → 1.0 迁移指南](/zh/guide/migration)。

| 旧命令 | 新命令 |
|-----|-----|
| `ais add <name> [alias]`（顶层，自动猜测工具） | `ais <tool> <subtype> add <name> [alias]`，或 `ais <subtype> add <name> --tools <tool>` |
| `ais remove <alias>`（顶层，自动猜测工具） | `ais <tool> <subtype> remove <alias>`——如果不记得是哪个工具，可以先用 `ais search --configured <alias>` 查找 |
| `ais user install` | `ais install -g` |

## 跨平台链接模式（`--link-mode`）

完整原理与降级说明见 [跨平台与链接模式](/zh/guide/link-modes)。

适用于 `add`、`add-all`、`install` 与 `import`（工具级、子类型级、广播级与顶层命令）：

<!-- AUTO-GENERATED:LINK_MODES_ZH START -->
| 取值 | 行为 |
|---|---|
| `auto` *（默认）* | `symlink` → `junction`（Windows 目录）→ `copy`（文件与目录） |
| `symlink` | 仅使用符号链接 |
| `junction` | 仅使用 Windows 目录联接（仅目录） |
| `hardlink` | 显式启用硬链接（仅文件；按 inode `(dev, ino)` 追踪，上游更新源文件不会误报冲突） |
| `copy` | 独立副本，规范化 SHA-256 指纹存储在项目外的 `~/.ais/state/<project-hash>.json`（保护用户本地修改） |
<!-- AUTO-GENERATED:LINK_MODES_ZH END -->

传入非法 `--link-mode` 时以退出码 `2`（`INVALID_USAGE`）快速失败。`ais git <args> --json` 在成功与失败时均输出结构化 JSON `{ ok, command: "git", exitCode, stdout, stderr, errors }`。
