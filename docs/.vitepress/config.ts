import { defineConfig } from "vitepress";

// Strictly A-Z ordered tool guide items
const toolItemsEn = [
  { text: "All Tools Overview", link: "/guide/tool-guides" },
  { text: "AGENTS.md", link: "/tools/agents-md" },
  { text: "Antigravity CLI (agy)", link: "/tools/antigravity-cli" },
  { text: "Claude Code", link: "/tools/claude" },
  { text: "Cline", link: "/tools/cline" },
  { text: "CodeBuddy", link: "/tools/codebuddy" },
  { text: "Codex", link: "/tools/codex" },
  { text: "Cursor", link: "/tools/cursor" },
  { text: "DeepSeek Harness (dsh)", link: "/tools/deepseek" },
  { text: "Gemini CLI", link: "/tools/gemini" },
  { text: "GitHub Copilot", link: "/tools/copilot" },
  { text: "Goose", link: "/tools/goose" },
  { text: "Kimi Code CLI", link: "/tools/kimi" },
  { text: "Kiro", link: "/tools/kiro" },
  { text: "Mistral Vibe", link: "/tools/mistral-vibe" },
  { text: "OpenCode", link: "/tools/opencode" },
  { text: "Pi Coding Agent", link: "/tools/pi" },
  { text: "Qoder", link: "/tools/qoder" },
  { text: "Qwen Code", link: "/tools/qwen" },
  { text: "Roo Code", link: "/tools/roo" },
  { text: "Trae", link: "/tools/trae" },
  { text: "Warp", link: "/tools/warp" },
  { text: "Windsurf", link: "/tools/windsurf" },
];

const toolItemsZh = [
  { text: "工具指南总览", link: "/zh/guide/tool-guides" },
  { text: "AGENTS.md", link: "/zh/tools/agents-md" },
  { text: "Antigravity CLI (agy)", link: "/zh/tools/antigravity-cli" },
  { text: "Claude Code", link: "/zh/tools/claude" },
  { text: "Cline", link: "/zh/tools/cline" },
  { text: "CodeBuddy", link: "/zh/tools/codebuddy" },
  { text: "Codex", link: "/zh/tools/codex" },
  { text: "Cursor", link: "/zh/tools/cursor" },
  { text: "DeepSeek Harness (dsh)", link: "/zh/tools/deepseek" },
  { text: "Gemini CLI", link: "/zh/tools/gemini" },
  { text: "GitHub Copilot", link: "/zh/tools/copilot" },
  { text: "Goose", link: "/zh/tools/goose" },
  { text: "Kimi Code CLI", link: "/zh/tools/kimi" },
  { text: "Kiro", link: "/zh/tools/kiro" },
  { text: "Mistral Vibe", link: "/zh/tools/mistral-vibe" },
  { text: "OpenCode", link: "/zh/tools/opencode" },
  { text: "Pi Coding Agent", link: "/zh/tools/pi" },
  { text: "Qoder", link: "/zh/tools/qoder" },
  { text: "Qwen Code", link: "/zh/tools/qwen" },
  { text: "Roo Code", link: "/zh/tools/roo" },
  { text: "Trae", link: "/zh/tools/trae" },
  { text: "Warp", link: "/zh/tools/warp" },
  { text: "Windsurf", link: "/zh/tools/windsurf" },
];

const guideSidebar = [
  {
    text: "Start Here",
    collapsed: false,
    items: [
      { text: "What is AIS?", link: "/guide/what-is-ais" },
      { text: "Getting Started", link: "/guide/getting-started" },
      { text: "Core Concepts", link: "/guide/core-concepts" },
    ],
  },
  {
    text: "Workflows",
    collapsed: false,
    items: [
      { text: "Project-Level Sync", link: "/guide/project-level" },
      { text: "User-Level Sync (--global)", link: "/guide/user-level" },
      { text: "Multiple Repositories", link: "/guide/multiple-repos" },
      { text: "Monorepo & Custom Dirs", link: "/guide/monorepo" },
      { text: "Import & Publish Assets", link: "/guide/import-rules" },
    ],
  },
  {
    text: "1.0 Capabilities",
    collapsed: false,
    items: [
      { text: "AI Agents & Automation", link: "/guide/ai-agents" },
      { text: "Cross-Platform & Link Modes", link: "/guide/link-modes" },
      { text: "ESM Plugins", link: "/guide/plugins" },
    ],
  },
  {
    text: "Operations & Migration",
    collapsed: false,
    items: [
      { text: "Migrating from 0.x to 1.0", link: "/guide/migration" },
      { text: "Troubleshooting & FAQ", link: "/guide/troubleshooting" },
    ],
  },
  {
    text: "Tool Guides (A–Z)",
    collapsed: true,
    items: toolItemsEn,
  },
];

const guideSidebarZh = [
  {
    text: "快速入门",
    collapsed: false,
    items: [
      { text: "什么是 AIS？", link: "/zh/guide/what-is-ais" },
      { text: "快速开始", link: "/zh/guide/getting-started" },
      { text: "核心概念", link: "/zh/guide/core-concepts" },
    ],
  },
  {
    text: "核心工作流",
    collapsed: false,
    items: [
      { text: "项目级同步", link: "/zh/guide/project-level" },
      { text: "用户级同步（--global）", link: "/zh/guide/user-level" },
      { text: "多仓库组合", link: "/zh/guide/multiple-repos" },
      { text: "Monorepo 与自定义目录", link: "/zh/guide/monorepo" },
      { text: "导入与发布资产", link: "/zh/guide/import-rules" },
    ],
  },
  {
    text: "1.0 核心能力",
    collapsed: false,
    items: [
      { text: "AI Agent 与自动化", link: "/zh/guide/ai-agents" },
      { text: "跨平台与链接模式", link: "/zh/guide/link-modes" },
      { text: "ESM 插件系统", link: "/zh/guide/plugins" },
    ],
  },
  {
    text: "迁移与排障",
    collapsed: false,
    items: [
      { text: "从 0.x 迁移到 1.0", link: "/zh/guide/migration" },
      { text: "故障排查与常见问题", link: "/zh/guide/troubleshooting" },
    ],
  },
  {
    text: "工具指南（A–Z）",
    collapsed: true,
    items: toolItemsZh,
  },
];

const toolsSidebar = [
  {
    text: "Tool Guides (A–Z)",
    collapsed: false,
    items: toolItemsEn,
  },
  {
    text: "Directory Matrix",
    items: [
      { text: "Supported Tools (84 Tools / 241 Adapters)", link: "/reference/supported-tools" },
    ],
  },
];

const toolsSidebarZh = [
  {
    text: "工具指南（A–Z）",
    collapsed: false,
    items: toolItemsZh,
  },
  {
    text: "目录矩阵",
    items: [
      { text: "支持的工具（84 工具 / 241 适配器）", link: "/zh/reference/supported-tools" },
    ],
  },
];

const referenceSidebar = [
  {
    text: "Reference",
    items: [
      { text: "CLI Reference", link: "/reference/cli" },
      { text: "Configuration (ai-rules-sync.json)", link: "/reference/configuration" },
      { text: "Supported Tools (A–Z)", link: "/reference/supported-tools" },
      { text: "Formal Verification & Drift Guards", link: "/reference/verification" },
      { text: "Architecture & Security", link: "/reference/architecture" },
    ],
  },
];

const referenceSidebarZh = [
  {
    text: "参考手册",
    items: [
      { text: "CLI 命令参考", link: "/zh/reference/cli" },
      { text: "配置参考（ai-rules-sync.json）", link: "/zh/reference/configuration" },
      { text: "支持的工具（A–Z）", link: "/zh/reference/supported-tools" },
      { text: "形式化验证与防漂移", link: "/zh/reference/verification" },
      { text: "架构与安全边界", link: "/zh/reference/architecture" },
    ],
  },
];

export default defineConfig({
  title: "AI Rules Sync",
  description:
    "Asset federation toolkit for native agent skills, rules, commands, and agents — many Git repos, many projects, across 84 verified tools.",
  base: "/ai-rules-sync/",
  lastUpdated: true,

  head: [
    [
      "link",
      {
        rel: "icon",
        type: "image/svg+xml",
        href: "/ai-rules-sync/logo.svg",
      },
    ],
  ],

  locales: {
    root: {
      label: "English",
      lang: "en",
      themeConfig: {
        nav: [
          { text: "Guide", link: "/guide/getting-started", activeMatch: "/guide/" },
          { text: "Reference", link: "/reference/cli", activeMatch: "/reference/" },
          { text: "Tools", link: "/guide/tool-guides", activeMatch: "/tools/" },
          { text: "Verification", link: "/reference/verification" },
        ],
        sidebar: {
          "/guide/": guideSidebar,
          "/tools/": toolsSidebar,
          "/reference/": referenceSidebar,
        },
        editLink: {
          pattern: "https://github.com/lbb00/ai-rules-sync/edit/main/docs/:path",
          text: "Edit this page on GitHub",
        },
      },
    },
    zh: {
      label: "中文",
      lang: "zh-CN",
      themeConfig: {
        nav: [
          { text: "指南", link: "/zh/guide/getting-started", activeMatch: "/zh/guide/" },
          { text: "参考", link: "/zh/reference/cli", activeMatch: "/zh/reference/" },
          { text: "工具", link: "/zh/guide/tool-guides", activeMatch: "/zh/tools/" },
          { text: "形式化验证", link: "/zh/reference/verification" },
        ],
        sidebar: {
          "/zh/guide/": guideSidebarZh,
          "/zh/tools/": toolsSidebarZh,
          "/zh/reference/": referenceSidebarZh,
        },
        editLink: {
          pattern: "https://github.com/lbb00/ai-rules-sync/edit/main/docs/:path",
          text: "在 GitHub 上编辑此页",
        },
        outline: {
          label: "本页目录",
        },
        docFooter: {
          prev: "上一页",
          next: "下一页",
        },
        lastUpdated: {
          text: "最后更新",
        },
      },
    },
  },

  themeConfig: {
    socialLinks: [
      { icon: "github", link: "https://github.com/lbb00/ai-rules-sync" },
    ],
    search: {
      provider: "local",
    },
    footer: {
      message: "Released under the Unlicense.",
      copyright: "Copyright © 2024-present AI Rules Sync",
    },
  },
});
