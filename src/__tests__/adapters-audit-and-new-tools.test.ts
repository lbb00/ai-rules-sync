import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';
import { adapterRegistry, getAdapter } from '../adapters/index.js';
import { CLI_GROUP_TOOL_MAP, resolveToolByCliName, cliNameForTool } from '../adapters/cli-groups.js';
import { RepoConfig } from '../config.js';

describe('Adapters audit, userTargetDir fixes, A-Z ordering, and new mainstream tools', () => {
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

    it('keeps CLI_GROUP_TOOL_MAP keys in strict A-Z order', () => {
      const keys = Object.keys(CLI_GROUP_TOOL_MAP);
      const sorted = [...keys].sort((a, b) => a.localeCompare(b));
      expect(keys).toEqual(sorted);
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
      expect(kimiSkills.targetDir).toBe('.kimi/skills');
      expect(kimiSkills.userTargetDir).toBe('.kimi/skills');
      expect(kimiAgents.targetDir).toBe('.kimi/agents');
      expect(kimiAgents.userTargetDir).toBe('.kimi/agents');

      for (const adapter of adapterRegistry.all()) {
        expect(adapter.targetDir).not.toContain('.kimi-code');
        expect(adapter.defaultSourceDir).not.toContain('.kimi-code');
        expect(adapter.userTargetDir ?? '').not.toContain('.kimi-code');
      }
    });
  });

  describe('Systemic userTargetDir fixes', () => {
    it.each([
      ['antigravity-cli', 'rules', '.agents/rules', '.gemini/config/rules'],
      ['antigravity-cli', 'skills', '.agents/skills', '.gemini/config/skills'],
      ['deepseek', 'md', '.', '.dsh'],
      ['deepseek', 'skills', '.dsh/skills', '.dsh/skills'],
      ['goose', 'skills', '.goose/skills', '.agents/skills'],
      ['hermes', 'skills', '.agents/skills', '.hermes/skills'],
      ['openclaw', 'skills', '.agents/skills', '.openclaw/skills'],
      ['opencode', 'md', '.', '.config/opencode'],
      ['pi', 'prompts', '.pi/prompts', '.pi/agent/prompts'],
      ['pi', 'skills', '.pi/skills', '.pi/agent/skills'],
      ['trae-cn', 'skills', '.trae/skills', '.trae-cn/skills'],
      ['windsurf', 'commands', '.windsurf/workflows', '.codeium/windsurf/global_workflows'],
      ['windsurf', 'rules', '.windsurf/rules', '.codeium/windsurf/memories'],
      ['windsurf', 'skills', '.windsurf/skills', '.codeium/windsurf/skills'],
    ])('%s/%s has targetDir=%s and userTargetDir=%s', (tool, subtype, targetDir, userTargetDir) => {
      const adapter = getAdapter(tool, subtype);
      expect(adapter.targetDir).toBe(targetDir);
      expect(adapter.userTargetDir).toBe(userTargetDir);
    });
  });

  describe('New adapters for existing tools and 7 missing mainstream tools', () => {
    it.each([
      ['aider', 'md', '.', 'file'],
      ['antigravity-cli', 'rules', '.agents/rules', 'file'],
      ['codebuddy', 'agents', '.codebuddy/agents', 'file'],
      ['codebuddy', 'workflows', '.codebuddy/workflows', 'file'],
      ['continue', 'agents', '.continue/agents', 'file'],
      ['crush', 'skills', '.agents/skills', 'directory'],
      ['deepseek', 'md', '.', 'file'],
      ['mistral-vibe', 'agents', '.vibe/agents', 'file'],
      ['mistral-vibe', 'prompts', '.vibe/prompts', 'file'],
      ['mistral-vibe', 'skills', '.vibe/skills', 'directory'],
      ['openclaw', 'skills', '.agents/skills', 'directory'],
      ['opencode', 'md', '.', 'file'],
      ['openhands', 'skills', '.agents/skills', 'directory'],
      ['qoder', 'skills', '.agents/skills', 'directory'],
      ['roo', 'commands', '.roo/commands', 'file'],
      ['roo', 'rules', '.roo/rules', 'file'],
      ['roo', 'skills', '.roo/skills', 'directory'],
      ['trae-cn', 'skills', '.trae/skills', 'directory'],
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
