# 形式化验证与高强度测试

1.0 同步引擎（`src/sync-engine.ts`、`src/dotany/manager.ts`、`src/project-config.ts` 和 `src/dotany/manifest/json.ts`）由三层互补手段校验。每一层针对不同类别的问题：随机测试探索真实代码路径，模型检测穷尽状态机的有限抽象，Lean 证明则对所有输入确立抽象性质。

源文件概览：[`verification/README.md`](https://github.com/lbb00/ai-rules-sync/blob/main/verification/README.md)。

## 三层验证

| 层次 | 检查内容 | 位置 |
|---|---|---|
| 1. 属性测试与有状态模糊测试 | 真实的 TypeScript 实现，使用随机输入和随机操作序列 | [`src/__tests__/fuzz/`](https://github.com/lbb00/ai-rules-sync/blob/main/src/__tests__/fuzz) |
| 2. TLA+ / TLC 模型检测 | 同步、回滚、`dotfile`/`any` 与跨平台降级状态机有限模型的每一个可达状态 | [`SyncEngine.tla`](https://github.com/lbb00/ai-rules-sync/blob/main/verification/tla/SyncEngine.tla) 与 [`DotfileAnySync.tla`](https://github.com/lbb00/ai-rules-sync/blob/main/verification/tla/DotfileAnySync.tla) |
| 3. Lean 4 证明 | 关于配置合并、源目录解析和同步操作的机器检查定理 | [`verification/lean/`](https://github.com/lbb00/ai-rules-sync/tree/main/verification/lean) |

### 1. 属性测试与有状态模糊测试（`fast-check` + Vitest）

- `manifest-config.fuzz.test.ts`
  - 三层配置合并优先级（`local > project > user`）、结合律、幂等性、确定性、单位元和不修改输入。
  - 四级 `resolveSourceDir` 优先级（`override > explicit > wildcard > default`）。
  - 原型污染与继承的 `Object.prototype` 键（`__proto__`、`constructor`、`prototype`、`toString`、`valueOf`、`hasOwnProperty`）。
  - 损坏的 JSON、非对象 JSON 根节点（`null`、数组、原始值）、非法配置版本、异常 Unicode 键、尾部斜杠和冲突条目。
- `sync-engine.fuzz.test.ts`
  - 对 `DotfileManager` 做有状态的基于模型的模糊测试：随机组合已有用户文件、断链/悬空软链、`add` / `apply` / `remove` / `unstow`，以及操作中途的故障注入（`add` 写 manifest 失败、`import` 删除原文件后失败）。
  - 直接对 `linkEntry` / `unlinkEntry` 做模糊测试：替换断链、保护用户文件、幂等性，以及拒绝路径穿越（`..`）和空字节。

### 2. TLA+ / TLC 模型检测

`SyncEngine.tla` 建模多步同步与回滚状态机，包括 `CreateUserFile`、`CreateBrokenLink`、`BeginAdd` / `CommitAdd` / `FailAddAndRollback`、`BeginImport` / `CommitImport` / `FailImportAndRollback`、`Remove`、`Unstow`，以及 `BeginApply` / `StepApply` / `FinishApply`。

<!-- AUTO-GENERATED:TLA_STATS_ZH START -->
以下两份规范已由 TLC 穷举检测，均达到 **0 不变式违例**：

- **`SyncEngine.tla`**（3 槽位、2 源）：**166,718 个状态（去重后 31,519 个）**，6 项不变式。
- **`DotfileAnySync.tla`**（2 槽位、2 源，覆盖 symlink / junction / hardlink / copy 与原子 import 回滚）：**1,641,081 个状态（去重后 243,800 个）**，10 项不变式。
<!-- AUTO-GENERATED:TLA_STATS_ZH END -->

| 不变式 | 含义 |
|---|---|
| `TypeOK` | 所有变量始终处于声明的类型范围内。 |
| `UserFilePreservation` | 预先存在的非托管用户文件绝不会被销毁或覆盖（该槽位正在 `import` 的过程除外，失败时会回滚）。 |
| `RollbackConsistency` | 失败触发回滚后，文件系统和 manifest 与操作前的快照完全一致。 |
| `NoOrphanManagedLinks` | 引擎空闲时，磁盘上每个托管软链接都有相同的 manifest 条目。 |
| `CleanEmptyManifestHasNoManagedLinks` | 空闲且 manifest 为空（`unstow` 之后）时，不残留任何托管软链接。 |
| `ApplyIdempotency` | 对已同步的空闲状态再次 apply 是纯粹的空操作。 |

### 3. Lean 4 机器检查证明

<!-- AUTO-GENERATED:LEAN_STATS_ZH START -->
当前共 **39 条机器检查定理**、**0 个 `sorry`**（Lean v4.14.0），由 `npm run verify:lean` 验证。
<!-- AUTO-GENERATED:LEAN_STATS_ZH END -->

`AiRulesSync/ConfigMerge.lean` — 13 条定理，建模 `mergeCombined`、`mergeLayeredConfigs` 和 `resolveSourceDir`：

| 定理 | 内容 |
|---|---|
| `mergeLayer_override_wins` | 覆盖层中存在的键取覆盖层的值。 |
| `mergeLayer_fallback_base` | 覆盖层中不存在的键保留基础层的值。 |
| `mergeThreeLayer_local_precedence` | 三层合并中，`local` 定义了该键时以 `local` 为准。 |
| `mergeThreeLayer_project_precedence` | `local` 未定义该键时以 `project` 为准。 |
| `mergeThreeLayer_user_fallback` | 仅当 `local` 和 `project` 都未定义该键时才使用 `user`。 |
| `mergeLayer_assoc` | 合并满足结合律。 |
| `mergeLayer_idem` | 一层与自身合并仍为该层。 |
| `mergeLayer_empty_left` | 左侧合并空层是单位元。 |
| `mergeLayer_empty_right` | 右侧合并空层是单位元。 |
| `resolveSourceDir_override_wins` | 显式 override 优先于其他所有源目录设置。 |
| `resolveSourceDir_explicit_wins` | 条目级源目录优先于通配符和默认值。 |
| `resolveSourceDir_wildcard_wins` | 通配符（`*`）源目录优先于默认值。 |
| `resolveSourceDir_default_fallback` | 其他都未设置时使用适配器默认值。 |

`AiRulesSync/SyncModel.lean` — 7 条定理，建模 `apply`、`add`、`import`、`remove` 和 `unstow`：

| 定理 | 内容 |
|---|---|
| `applyState_idempotent` | `applyState` 对任意文件系统和 manifest 都幂等。 |
| `applyState_preserves_userFile` | `applyState` 绝不销毁或修改非托管用户文件。 |
| `addRollback_exact_restoration` | 失败的 `add` 回滚后精确恢复到操作前状态。 |
| `importRollback_exact_restoration` | 失败的 `import` 回滚后精确恢复到导入前状态，包括原用户文件。 |
| `removeSlot_preserves_userFile` | `remove` 绝不删除或改动非托管用户文件。 |
| `unstowState_preserves_userFile` | `unstow` 绝不销毁非托管用户文件。 |
| `unstowState_no_managed_links` | 在一致状态上执行 `unstow` 后，不残留任何托管软链接。 |

## 工具路径一手核验

每个适配器路径都对照一手证据核验：工具自身源码或安装包、能在 Linux 运行的工具的真实 CLI 安装，或闭源工具的厂商官方文档。台账见 [`verification/tool-source-audit.md`](https://github.com/lbb00/ai-rules-sync/blob/main/verification/tool-source-audit.md)。

| 核验方式 | 工具数 |
|---|---:|
| 一手源码 / 安装包 | 41 |
| 闭源，官方文档 | 42 |
| 开放标准（`agents-md`） | 1 |
| **支持总数** | **84 个工具 / 241 个适配器** |

核验从 86 个工具 / 243 个适配器开始，移除了没有一手依据或与其他工具重复的条目：`codemaker`、`rovo`（与 `rovodev` 重复）以及 `aider-skills` 适配器。同时修正了若干路径，例如 Antigravity CLI 的 `agents`、Autohand Code CLI 的 skills（`.autohand/skills`）和 ForgeCode 的全局 skills 目录（`~/forge/skills`）。最终工具列表严格按 A-Z 排序，见 [支持的工具](/zh/reference/supported-tools)。

## 运行检查

```bash
pnpm run test:fuzz      # fast-check 属性与模糊测试
pnpm run verify:tla     # TLC（需要 Java 和 tla2tools.jar；可用 TLA2TOOLS_JAR 指定路径）
pnpm run verify:lean    # Lean 4 / lake build
pnpm run verify:all     # 依次运行 test:fuzz、verify:tla、verify:lean
```

<!-- AUTO-GENERATED:VITEST_STATS_ZH START -->
完整测试套件：**69 个测试文件 / 565 项测试**（含 **3 套模糊测试 / 18 项模糊测试**），在 `AIS_VERIFY_INVARIANTS=1` 下全部通过。
<!-- AUTO-GENERATED:VITEST_STATS_ZH END -->

## 防漂移机制（模型 ↔ 代码 ↔ 文档）

形式化规范与文档只有在偏离代码时会**自动报错**才具备长期可信度。以下每一道护栏均接入 `pnpm run check:drift` 与 `.github/workflows/verify.yml`：

### A. 形式化模型 ↔ 代码
1. **单一事实源契约（`src/verification-contract.ts` + `scripts/check-model-conformance.mjs`）**：对比 TypeScript、TLA+ 与 Lean 中共享的枚举与优先级顺序（链接模式、目标分类、TLA+ 阶段与槽位、Lean 硬链接分类、配置合并优先级、退出码），任意一方不一致即报错。
2. **可追溯清单与 AST 函数体哈希（`verification/traceability.json` + `scripts/verify-trace.mjs`）**：按 A-Z 顺序将全部 TLA+ 不变式/动作（24 项）与 Lean 定理（39 项）映射到对应的 TS 导出符号与 Vitest 测试文件，并记录去注释、归一化空白后的 AST 函数体 SHA-256 哈希。修改被建模的 TS 函数却未审视模型与更新清单会直接失败。
3. **基于 TLA+ 轨迹的真实代码回放（`scripts/gen-tla-traces.mjs` + `src/__tests__/tla-trace-conformance.test.ts`）**：用固定随机种子运行 TLC 生成确定性轨迹语料（`verification/traces/*.traces.json`），逐步回放到真实 `DotfileManager`（含故障注入）并在每个 `Idle` 状态核验精化映射。`verify:traces:check` 确保语料与当前 TLA+ 规范一致。
4. **Lean 4 ↔ TS 差分测试（`verification/lean/AiRulesSync/Oracle.lean` + `src/__tests__/lean-differential.test.ts`）**：编译可执行 Lean 预言机（`ais-lean-oracle`），使用 `fast-check` 随机输入同时驱动 Lean 与真实 TS 实现（`mergeLayeredConfigs`、`resolveSourceDir`、`assertSafeTargetPath`、`DotfileManager.classifyTarget`），断言输出完全一致。
5. **运行时不变式断言（`assertInvariant`）**：在 `AIS_VERIFY_INVARIANTS=1`（模糊测试与 CI）下激活，于 `DotfileManager` 关键路径实时检查状态机不变式。

### B. 单一协议（`spec/`）→ 代码与文档同源生成
1. **单一协议代码 + 文档生成器（`spec/` + `scripts/spec-gen.mjs`）**：三份权威协议文件（`spec/tools.json`、`spec/config.schema.json`、`spec/cli.json`）配合 TypeScript Compiler API 对 `src/plugins/{types,public}.ts` 的 AST 解析，**同时生成**运行时 TypeScript 模块（`src/generated/*.generated.ts`：84 工具/241 适配器声明、内嵌配置 JSON Schema 与零依赖结构校验器、CLI 退出码/广播组契约）和全部中英文结构化参考文档（工具矩阵、44 份单工具路径表、CLI 全局选项与命令总表、配置字段参考、插件公开 API 与生命周期钩子表），彻底消除手写双源 `docs/supported-tools.json`。`npm run spec:check` 在任何生成代码或文档偏离时立即失败，`src/__tests__/spec-protocol.test.ts` 核验协议与运行时 `adapterRegistry` / Commander 命令树 1:1 完全一致。
2. **实测验证统计区块（`scripts/docs-gen.mjs`）**：将 `verification/results.json` 的实测数据渲染到中英文 README 与验证文档的 `<!-- AUTO-GENERATED:<NAME> START/END -->` 区块；`--check` 发现任何差异即失败。
2. **数据驱动的验证统计（`verification/results.json` + `scripts/verify-all.mjs`）**：自动采集 Vitest/fuzz/TLC/Lean/适配器实测数据并记录输入文件哈希；规范或测试变更后若未刷新 `results.json`，`docs:check` 会直接报错。
4. **文档 CLI 示例、JSON 配置与链接校验（`scripts/check-docs-examples.mjs`）**：对照 `ais schema --json` 校验文档代码块中的每条 `ais ...` 命令（命令/子类型/选项/枚举值），使用由 `spec/config.schema.json` 生成的 `validateConfigDocument` 校验全部 JSON 配置示例，并校验相对路径与 GitHub `main` 链接。

### 合法变更更新流程
当你有意修改被建模的 TS 实现、TLA+/Lean 规范或 CLI 参数时，按以下步骤同步更新：
1. 若语义有变，先更新对应 TLA+/Lean 模型并运行 `pnpm run verify:tla && pnpm run verify:lean`。
2. 刷新轨迹语料与可追溯哈希：`pnpm run verify:traces:gen && pnpm run verify:trace -- --update`。
3. 重新生成协议代码与文档、构建并刷新实测数据：`pnpm run spec:gen && pnpm run build && pnpm run verify:all && pnpm run docs:gen`。
4. 运行全量防漂移检查确认通过：`pnpm run check:drift`。
