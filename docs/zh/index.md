---
layout: home

hero:
  name: AI Rules Sync
  text: 原生资产。多仓。多项目。
  tagline: 用软链接做资产联邦，不是格式转换器。从 Git 仓库组合 skills、rules、commands、agents 到每个项目，覆盖 84 个已核验工具。
  actions:
    - theme: brand
      text: 快速开始
      link: /zh/guide/getting-started
    - theme: alt
      text: 什么是 AIS？
      link: /zh/guide/what-is-ais
    - theme: alt
      text: GitHub
      link: https://github.com/lbb00/ai-rules-sync

features:
  - icon: 🔗
    title: 软链接，不复制
    details: 在源仓库改一次，所有已链接项目立刻生效。
  - icon: 🧩
    title: 多对多组合
    details: 一个项目可混合公司仓、个人仓和社区仓，并跨工具映射目录。
  - icon: 📦
    title: 原生文件
    details: AIS 不改写你的资产。skills 还是 skills，rules 还是 rules。
  - icon: 👥
    title: 团队一键恢复
    details: 提交 ai-rules-sync.json。同事和 CI 运行 ais install。
  - icon: 🏠
    title: 用户级配置
    details: 把 CLAUDE.md、GEMINI.md 和个人规则同步到 $HOME。新机器用 ais install -g。
  - icon: 🛠️
    title: 84 个已核验工具 / 241 个适配器
    details: 严格按 A-Z 排序。每个适配器路径都对照工具自身源码、安装包或官方文档核验。
    link: /zh/reference/supported-tools
  - icon: 🤖
    title: AI Agent 友好的 CLI
    details: "--json 输出、--dry-run 预览、--no-input 非交互安全、0–4 语义退出码，以及 ais schema 与内置 ais skill。"
    link: /zh/reference/cli
  - icon: ✅
    title: 形式化验证的核心
    details: TLA+/TLC 模型检测、Lean 4 机器检查证明，以及 fast-check 属性与模糊测试。
    link: /zh/reference/verification
---
