---
layout: home

hero:
  name: AI Rules Sync
  text: 原生资产。多仓。多项目。
  tagline: 基于符号链接与跨平台降级的资产联邦工具，不做格式改写。从任意 Git 仓库组合 skills、rules、commands 和 agents 到每个项目，覆盖 84 个已核验 AI 编程工具。
  actions:
    - theme: brand
      text: 快速开始
      link: /zh/guide/getting-started
    - theme: alt
      text: CLI 命令参考
      link: /zh/reference/cli
    - theme: alt
      text: GitHub
      link: https://github.com/lbb00/ai-rules-sync

features:
  - icon: 🛠️
    title: 84 个已核验工具 / 241 个适配器
    details: 严格按 A–Z 排序。每个适配器的路径、模式与文件后缀均对照工具自身源码、安装包或官方文档核验。
    link: /zh/reference/supported-tools
  - icon: 🤖
    title: AI Agent 原生 CLI
    details: 结构化 --json 输出、--dry-run 变更预览、--no-input 非交互安全、0–4 语义退出码、实时 ais schema 自省与内置 ais skill。
    link: /zh/guide/ai-agents
  - icon: 🔀
    title: 跨平台 dotany 降级引擎
    details: 支持按目标配置 --link-mode（auto、symlink、junction、hardlink、copy），具备 SHA-256 副本漂移保护、inode 硬链接追踪、项目外状态存储与原子回滚。
    link: /zh/guide/link-modes
  - icon: 🔌
    title: 轻量级 ESM 插件系统
    details: 通过 ai-rules-sync/plugin 导出的 definePlugin() 注册自定义声明式 Tool Adapter 与 10 个 JS 生命周期钩子，默认拒绝未信任项目插件。
    link: /zh/guide/plugins
  - icon: ✅
    title: 形式化验证与防漂移护栏
    details: 结合 TLA+/TLC 模型检测、Lean 4 机器检查证明（0 sorry）、fast-check 有状态模糊测试，以及接入 CI 的模型 ↔ 代码 ↔ 文档防漂移检查。
    link: /zh/reference/verification
  - icon: 🌐
    title: 全局与团队工作流
    details: 支持项目级、本地私有级与用户级（--global）三层配置，支持按 profile 广播分发，一键 ais install 恢复团队项目或新机器环境。
    link: /zh/guide/getting-started
---
