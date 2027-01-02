import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';
import { adapterRegistry, getAdapter } from '../adapters/index.js';
import { BROADCAST_GROUPS, CLI_GROUP_TOOL_MAP, resolveToolByCliName, cliNameForTool } from '../adapters/cli-groups.js';
import { RepoConfig } from '../config.js';

describe('Adapters full ecosystem audit, userTargetDir fixes, A-Z ordering, and new tools', () => {
  describe('Strict alphabetical ordering (A-Z)', () => {
    it('registers all adapters in strict A-Z order by (tool, subtype)', () => {
      const all = adapterRegistry.all();
      const keys = all.map(a => `${a.tool}:${a.subtype}`);
      const sorted = [...keys].sort((a, b) => {
        const [ta, sa] = a.split(':');
        const [tb, sb] = b.split(':');
        return ta.localeCompare(tb) || sa.localeCompare(sb);
      });
      expect(keys).toEqual(sorted);
    });

    it('keeps CLI_GROUP_TOOL_MAP and BROADCAST_GROUPS keys in strict A-Z order', () => {
      const cliKeys = Object.keys(CLI_GROUP_TOOL_MAP);
      expect(cliKeys).toEqual([...cliKeys].sort((a, b) => a.localeCompare(b)));

      const bgKeys = Object.keys(BROADCAST_GROUPS);
      expect(bgKeys).toEqual([...bgKeys].sort((a, b) => a.localeCompare(b)));
    });
  });

  describe('CLI aliases (agy, droid, dsh)', () => {
    it('resolves agy, droid, and dsh aliases cleanly', () => {
      expect(resolveToolByCliName('agy')).toBe('antigravity-cli');
      expect(resolveToolByCliName('droid')).toBe('factorydroid');
      expect(resolveToolByCliName('dsh')).toBe('deepseek');
      expect(cliNameForTool('antigravity-cli')).toBe('agy');
      expect(cliNameForTool('factorydroid')).toBe('droid');
      expect(cliNameForTool('deepseek')).toBe('dsh');
    });
  });

  describe('Kimi corrected paths', () => {
    it('uses .kimi/{skills,agents} and has no remaining .kimi-code references', () => {
      const kimiSkills = getAdapter('kimi', 'skills');
      const kimiAgents = getAdapter('kimi', 'agents');
      const kimiMd = getAdapter('kimi', 'md');
      expect(kimiSkills.targetDir).toBe('.kimi/skills');
      expect(kimiSkills.userTargetDir).toBe('.kimi/skills');
      expect(kimiAgents.targetDir).toBe('.kimi/agents');
      expect(kimiAgents.userTargetDir).toBe('.kimi/agents');
      expect(kimiMd.userTargetDir).toBe('.kimi');

      for (const adapter of adapterRegistry.all()) {
        expect(adapter.targetDir).not.toContain('.kimi-code');
        expect(adapter.defaultSourceDir).not.toContain('.kimi-code');
        expect(adapter.userTargetDir ?? '').not.toContain('.kimi-code');
      }
    });
  });

  describe('Systemic userTargetDir accuracy', () => {
    it.each([
      ['amp', 'md', '.', '.config/amp'],
      ['amp', 'skills', '.agents/skills', '.config/agents/skills'],
      ['antigravity-cli', 'agents', '.agents/agents', '.gemini/config/agents'],
      ['antigravity-cli', 'rules', '.agents/rules', '.gemini/config/rules'],
      ['antigravity-cli', 'skills', '.agents/skills', '.gemini/config/skills'],
      ['copilot-cli', 'agents', '.github/agents', '.copilot/agents'],
      ['copilot-cli', 'skills', '.github/skills', '.copilot/skills'],
      ['cortex-code', 'skills', '.cortex/skills', '.snowflake/cortex/skills'],
      ['crush', 'commands', '.crush/commands', '.config/crush/commands'],
      ['crush', 'skills', '.crush/skills', '.config/crush/skills'],
      ['deepagents', 'skills', '.deepagents/skills', '.deepagents/agent/skills'],
      ['deepseek', 'md', '.', '.dsh'],
      ['deepseek', 'skills', '.dsh/skills', '.dsh/skills'],
      ['devin', 'skills', '.devin/skills', '.config/devin/skills'],
      ['goose', 'skills', '.goose/skills', '.config/goose/skills'],
      ['hermes', 'skills', '.agents/skills', '.hermes/skills'],
      ['mimocode', 'skills', '.mimocode/skills', '.config/mimocode/skills'],
      ['openclaw', 'skills', '.agents/skills', '.openclaw/skills'],
      ['opencode', 'md', '.', '.config/opencode'],
      ['pi', 'md', '.', '.pi/agent'],
      ['pi', 'prompts', '.pi/prompts', '.pi/agent/prompts'],
      ['pi', 'skills', '.pi/skills', '.pi/agent/skills'],
      ['qoder-cn', 'skills', '.qoder/skills', '.qoder-cn/skills'],
      ['forgecode', 'skills', '.forge/skills', 'forge/skills'],
      ['trae-cn', 'rules', '.trae/rules', '.trae-cn/user_rules'],
      ['trae-cn', 'skills', '.trae/skills', '.trae-cn/skills'],
      ['windsurf', 'commands', '.windsurf/workflows', '.codeium/windsurf/global_workflows'],
      ['windsurf', 'rules', '.windsurf/rules', '.codeium/windsurf/memories'],
      ['windsurf', 'skills', '.windsurf/skills', '.codeium/windsurf/skills'],
      ['zed', 'md', '.', '.config/zed'],
      ['zed', 'skills', '.agents/skills', '.agents/skills'],
      ['zero', 'md', '.', '.config/zero'],
    ])('%s/%s has targetDir=%s and userTargetDir=%s', (tool, subtype, targetDir, userTargetDir) => {
      const adapter = getAdapter(tool, subtype);
      expect(adapter.targetDir).toBe(targetDir);
      expect(adapter.userTargetDir).toBe(userTargetDir);
    });
  });

  describe('Completed existing tools and all user-named + ecosystem tools', () => {
    it.each([
      ['adal', 'skills', '.adal/skills', 'directory'],
      ['aiassistant', 'rules', '.aiassistant/rules', 'file'],
      ['aider', 'md', '.', 'file'],
      ['aider-desk', 'skills', '.aider-desk/skills', 'directory'],
      ['antigravity-cli', 'rules', '.agents/rules', 'file'],
      ['bob', 'skills', '.bob/skills', 'directory'],
      ['claude', 'commands', '.claude/commands', 'file'],
      ['claude', 'workflows', '.claude/workflows', 'file'],
      ['codebuddy', 'agents', '.codebuddy/agents', 'file'],
      ['codebuddy', 'workflows', '.codebuddy/workflows', 'file'],
      ['codex', 'prompts', '.codex/prompts', 'file'],
      ['command-code', 'skills', '.commandcode/skills', 'directory'],
      ['continue', 'agents', '.continue/agents', 'file'],
      ['copilot-cli', 'skills', '.github/skills', 'directory'],
      ['crush', 'skills', '.crush/skills', 'directory'],
      ['deepseek', 'md', '.', 'file'],
      ['devin', 'skills', '.devin/skills', 'directory'],
      ['gitlab-duo', 'skills', '.agents/skills', 'directory'],
      ['goose', 'commands', '.goose/recipes', 'file'],
      ['grok-build', 'rules', '.grok/rules', 'file'],
      ['grok-build', 'skills', '.grok/skills', 'directory'],
      ['kiro', 'prompts', '.kiro/prompts', 'file'],
      ['letta-code', 'skills', '.letta/skills', 'directory'],
      ['mimocode', 'skills', '.mimocode/skills', 'directory'],
      ['mistral-vibe', 'skills', '.vibe/skills', 'directory'],
      ['openclaw', 'skills', '.agents/skills', 'directory'],
      ['opencode', 'md', '.', 'file'],
      ['openhands', 'rules', '.openhands/skills/rules', 'file'],
      ['qoder', 'rules', '.qoder/rules', 'file'],
      ['qoder', 'skills', '.qoder/skills', 'directory'],
      ['qoder-cn', 'skills', '.qoder/skills', 'directory'],
      ['qwen', 'workflows', '.qwen/workflows', 'file'],
      ['replit', 'md', '.', 'file'],
      ['roo', 'skills', '.roo/skills', 'directory'],
      ['rovodev', 'skills', '.rovodev/skills', 'directory'],
      ['tabnine', 'skills', '.tabnine/agent/skills', 'directory'],
      ['trae-cn', 'skills', '.trae/skills', 'directory'],
      ['zcode', 'workflows', '.zcode/workflows', 'file'],
      ['zoocode', 'skills', '.roo/skills', 'directory'],
    ])('registers %s/%s (%s, mode=%s)', (tool, subtype, targetDir, mode) => {
      const adapter = getAdapter(tool, subtype);
      expect(adapter.targetDir).toBe(targetDir);
      expect(adapter.mode).toBe(mode);
    });
  });

  describe('DeepSeek Harness (dsh) hybrid skills linking', () => {
    let tempDir: string;
    let repoDir: string;
    let projectDir: string;
    let repo: RepoConfig;

    beforeEach(async () => {
      tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ais-dsh-test-'));
      repoDir = path.join(tempDir, 'repo');
      projectDir = path.join(tempDir, 'project');
      await fs.ensureDir(path.join(repoDir, '.dsh/skills/bundle-skill'));
      await fs.writeFile(path.join(repoDir, '.dsh/skills/bundle-skill/SKILL.md'), '---\nname: bundle-skill\n---\n');
      await fs.writeFile(path.join(repoDir, '.dsh/skills/flat-skill.md'), '---\nname: flat-skill\n---\n');
      await fs.ensureDir(projectDir);
      repo = { name: 'test-repo', url: 'https://example.com/rules.git', path: repoDir };
    });

    afterEach(async () => {
      await fs.remove(tempDir);
    });

    it('links both directory skill bundles and flat .md skill files into .dsh/skills', async () => {
      const adapter = getAdapter('deepseek', 'skills');
      expect(adapter.mode).toBe('hybrid');

      const dirRes = await adapter.link({ projectPath: projectDir, name: 'bundle-skill', repo });
      expect(dirRes.linked).toBe(true);
      expect(await fs.pathExists(path.join(projectDir, '.dsh/skills/bundle-skill/SKILL.md'))).toBe(true);

      const fileRes = await adapter.link({ projectPath: projectDir, name: 'flat-skill', repo });
      expect(fileRes.linked).toBe(true);
      expect(fileRes.targetName).toBe('flat-skill.md');
      expect(await fs.pathExists(path.join(projectDir, '.dsh/skills/flat-skill.md'))).toBe(true);
    });
  });
});
