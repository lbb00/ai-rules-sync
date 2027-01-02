# 跨平台与链接模式

AIS 通过经过形式化验证的 `dotany` 引擎执行同步。在 macOS 与 Linux 上符号链接是默认首选，但在未开启开发者模式或无管理员权限的 Windows 环境下，创建符号链接可能被系统拒绝。AIS 1.0 通过 `--link-mode` 提供按目标粒度的跨平台降级策略。

## 可用链接模式

<!-- AUTO-GENERATED:LINK_MODES_ZH START -->
| 取值 | 行为 |
|---|---|
| `auto` *（默认）* | `symlink` → `junction`（Windows 目录）→ `copy`（文件与目录） |
| `symlink` | 仅使用符号链接 |
| `junction` | 仅使用 Windows 目录联接（仅目录） |
| `hardlink` | 显式启用硬链接（仅文件；按 inode `(dev, ino)` 追踪，上游更新源文件不会误报冲突） |
| `copy` | 独立副本，规范化 SHA-256 指纹存储在项目外的 `~/.ais/state/<project-hash>.json`（保护用户本地修改） |
<!-- AUTO-GENERATED:LINK_MODES_ZH END -->

## 使用 `--link-mode`

`add`、`add-all`、`install` 和 `import` 均支持 `--link-mode <auto|symlink|junction|hardlink|copy>`。传入非法值会以退出码 `2`（`INVALID_USAGE`）立即失败。

```bash
# 默认跨平台自动降级
ais cursor rules add react --link-mode auto

# 强制使用受管副本（带 SHA-256 漂移保护）
ais cursor rules add react --link-mode copy

# 显式对单文件启用硬链接（按 inode 追踪）
ais claude rules add style-guide --link-mode hardlink

# 在恢复工作区时覆盖链接模式
ais install --link-mode copy
```

在 `add` 时指定的模式会按条目持久化为 `ai-rules-sync.json` 中的 `linkMode`：

```json
{
  "version": 1,
  "cursor": {
    "rules": {
      "react": {
        "url": "https://github.com/org/company-rules.git",
        "linkMode": "copy"
      }
    }
  }
}
```

## 核心安全保证

### 1. 项目外状态存储（`~/.ais/state/`）

纯符号链接工作区**不会产生任何额外状态文件**。仅当存在受管 `copy` 或 `hardlink` 条目时，AIS 才会将元数据以原子方式写入项目目录之外的 `~/.ais/state/<project-hash>.json`，保证项目 `git status` 绝对干净。项目根目录遗留的 `.dotany-state.json` 会自动迁移。

### 2. SHA-256 漂移保护（`copy`）

对于每一份受管副本，`dotany` 都会记录同步内容的规范化 SHA-256 指纹。在更新或移除前，AIS 会重新计算磁盘上目标文件的哈希：

- 若哈希一致，说明文件未被本地改写，可安全更新或移除。
- 若用户在本地编辑了副本，AIS 会将其判定为**冲突**（退出码 `3`），绝不静默覆盖或删除你的改动（除非显式传入 `--force`）。

### 3. Inode 身份追踪（`hardlink`）

`hardlink` 仅对单文件显式启用（`auto` 不会自动选用硬链接）。由于硬链接与缓存源文件共享同一个底层 inode `(dev, ino)`，`dotany` 通过比对 `(dev, ino)` 而非快照内容哈希来识别归属——上游 `git pull` 更新源文件时绝不会误报冲突。

### 4. `import --force` 原子回滚

在执行 `import --force` 时，AIS 通过原子重命名将仓库中原文件移至备份路径（保留原 inode，不断开已有硬链接）；若后续复制或重建链接任一步失败，两侧文件都会精确回滚到操作前状态。

以上四项保证均由 TLC（`DotfileAnySync.tla`）、Lean 4（`DotfileAny.lean`）与 `fast-check` 模糊测试共同验证，详见[形式化验证与防漂移](/zh/reference/verification)。
