---
layout: home

hero:
  name: AI Rules Sync
  text: Native assets. Many repos. Many projects.
  tagline: Asset federation via symlinks and cross-platform fallbacks — not a format converter. Compose skills, rules, commands, and agents from any Git repository across 84 verified AI coding tools.
  actions:
    - theme: brand
      text: Get Started
      link: /guide/getting-started
    - theme: alt
      text: CLI Reference
      link: /reference/cli
    - theme: alt
      text: GitHub
      link: https://github.com/lbb00/ai-rules-sync

features:
  - icon: 🛠️
    title: 84 Verified Tools & 241 Adapters
    details: Strictly A–Z. Every adapter path, mode, and file suffix is audited against the tool's own source code, package, or official documentation.
    link: /reference/supported-tools
  - icon: 🤖
    title: AI-Agent Native CLI
    details: Structured --json output, --dry-run action plans, --no-input safety, semantic exit codes 0–4, live ais schema introspection, and a bundled ais skill.
    link: /guide/ai-agents
  - icon: 🔀
    title: Cross-Platform dotany Fallback
    details: Per-target --link-mode (auto, symlink, junction, hardlink, copy) with SHA-256 copy drift protection, inode hardlink tracking, out-of-tree state, and atomic rollback.
    link: /guide/link-modes
  - icon: 🔌
    title: Lightweight ESM Plugins
    details: Extend AIS with definePlugin() from ai-rules-sync/plugin to add custom declarative Tool Adapters and 10 JS lifecycle hooks behind a default-deny trust boundary.
    link: /guide/plugins
  - icon: ✅
    title: Formal Verification & Drift Guards
    details: TLA+/TLC model checking, Lean 4 machine-checked proofs (0 sorry), fast-check stateful fuzzing, and mechanical Model ↔ Code ↔ Docs drift guards in CI.
    link: /reference/verification
  - icon: 🌐
    title: Global & Team Workflows
    details: Layer project, private local, and user-level (--global) configs, broadcast across tool profiles, and restore any workspace or new machine with one ais install command.
    link: /guide/getting-started
---
