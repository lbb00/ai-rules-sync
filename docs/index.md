---
layout: home

hero:
  name: AI Rules Sync
  text: Native assets. Many repos. Many projects.
  tagline: Federation via symbolic links — not a format converter. Compose skills, rules, commands, and agents from Git repositories into every project, across 84 verified tools.
  actions:
    - theme: brand
      text: Get Started
      link: /guide/getting-started
    - theme: alt
      text: What is AIS?
      link: /guide/what-is-ais
    - theme: alt
      text: GitHub
      link: https://github.com/lbb00/ai-rules-sync

features:
  - icon: 🔗
    title: Symlinks, not copies
    details: Edit the source repository once. Every linked project sees the change immediately.
  - icon: 🧩
    title: Many-to-many compose
    details: Mix company, personal, and community repos in one project. Remap directories across tools.
  - icon: 📦
    title: Native files
    details: AIS never rewrites your assets. Skills stay skills, rules stay rules.
  - icon: 👥
    title: Team restore
    details: Commit ai-rules-sync.json. Teammates and CI run ais install.
  - icon: 🏠
    title: User-level configs
    details: Sync CLAUDE.md, GEMINI.md, and personal rules into $HOME. Restore with ais install -g.
  - icon: 🛠️
    title: 84 verified tools / 241 adapters
    details: Strictly A-Z. Every adapter path checked against the tool's own source, package, or official docs.
    link: /reference/supported-tools
  - icon: 🤖
    title: AI Agent-friendly CLI
    details: "--json output, --dry-run previews, --no-input safety, semantic exit codes 0–4, plus ais schema and a built-in ais skill."
    link: /reference/cli#ai-agent-non-interactive-usage
  - icon: ✅
    title: Formally verified core
    details: TLA+/TLC model checking, Lean 4 machine-checked proofs, and fast-check property and fuzz tests.
    link: /reference/verification
---
