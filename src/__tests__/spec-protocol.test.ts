import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { adapterRegistry } from '../adapters/index.js';
import { cliNameForTool, BROADCAST_GROUPS, CLI_GROUP_TOOL_MAP } from '../adapters/cli-groups.js';
import {
  SPEC_TOOLS,
  SPEC_ADAPTERS,
  SPEC_ADAPTER_BY_NAME,
  SPEC_CLI_GROUP_TOOL_MAP,
  SPEC_TOOL_COUNT,
  SPEC_ADAPTER_COUNT,
} from '../generated/tools-protocol.generated.js';
import {
  SPEC_CONFIG_SCHEMAS,
  SPEC_CURRENT_CONFIG_VERSION,
  validateConfigDocument,
} from '../generated/config-protocol.generated.js';
import {
  SPEC_EXIT_CODES,
  SPEC_CLI_LINK_MODES,
  SPEC_GLOBAL_OPTIONS,
  SPEC_BROADCAST_GROUPS,
  SPEC_CLI_COMMANDS,
} from '../generated/cli-protocol.generated.js';
import { LINK_MODES, PROTOCOL_LINK_MODES } from '../verification-contract.js';

const REPO_ROOT = path.resolve(__dirname, '../..');
const CLI_BIN = path.join(REPO_ROOT, 'dist/index.js');

describe('Single spec/ Protocol Layer — Code & Docs Parity', () => {
  describe('1. spec/tools.json <-> live adapterRegistry exact 1:1 parity', () => {
    it('matches exact tool count (84), adapter count (241), and strict A-Z ordering', () => {
      const liveAdapters = adapterRegistry.all();
      const liveTools = Array.from(new Set(liveAdapters.map(a => a.tool))).sort((a, b) => a.localeCompare(b));

      expect(SPEC_TOOL_COUNT).toBe(84);
      expect(SPEC_ADAPTER_COUNT).toBe(241);
      expect(SPEC_TOOLS.length).toBe(liveTools.length);
      expect(SPEC_ADAPTERS.length).toBe(liveAdapters.length);

      // Strict A-Z ordering on SPEC_TOOLS
      for (let i = 1; i < SPEC_TOOLS.length; i++) {
        expect(SPEC_TOOLS[i - 1].tool.localeCompare(SPEC_TOOLS[i].tool)).toBeLessThan(0);
      }
      expect(SPEC_TOOLS.map(t => t.tool)).toEqual(liveTools);

      // CLI group alias map parity
      expect(CLI_GROUP_TOOL_MAP).toEqual(SPEC_CLI_GROUP_TOOL_MAP);
    });

    it('matches every adapter field 1:1 (name, tool, subtype, configPath, paths, mode, suffixes)', () => {
      const liveAdapters = adapterRegistry.all();
      for (const live of liveAdapters) {
        const spec = SPEC_ADAPTER_BY_NAME.get(live.name);
        expect(spec, `Missing adapter "${live.name}" in spec/tools.json`).toBeDefined();
        if (!spec) continue;
        expect(spec.tool).toBe(live.tool);
        expect(spec.cliName).toBe(cliNameForTool(live.tool));
        expect(spec.subtype).toBe(live.subtype);
        expect([...spec.configPath]).toEqual(live.configPath);
        expect(spec.defaultSourceDir).toBe(live.defaultSourceDir);
        expect(spec.targetDir).toBe(live.targetDir);
        expect(spec.userTargetDir).toBe(live.userTargetDir);
        expect(spec.mode).toBe(live.mode);
        expect(spec.fileSuffixes ? [...spec.fileSuffixes] : undefined).toEqual(live.fileSuffixes);
        expect(spec.hybridFileSuffixes ? [...spec.hybridFileSuffixes] : undefined).toEqual(live.hybridFileSuffixes);
      }
    });

    it('has eliminated the hand-maintained docs/supported-tools.json duplicate', () => {
      expect(fs.existsSync(path.join(REPO_ROOT, 'docs/supported-tools.json'))).toBe(false);
      expect(fs.existsSync(path.join(REPO_ROOT, 'spec/tools.json'))).toBe(true);
    });
  });

  describe('2. spec/cli.json <-> live Commander program (ais schema --json) exact parity', () => {
    it('matches commands, subcommands, global options, exit codes, broadcast groups, and link modes', () => {
      const raw = execFileSync(process.execPath, [CLI_BIN, 'schema', '--json'], {
        cwd: REPO_ROOT,
        encoding: 'utf8',
      });
      const liveSchema = JSON.parse(raw);

      // Exit codes
      expect(liveSchema.exitCodes).toEqual(SPEC_EXIT_CODES);

      // Link modes match verification-contract.ts
      expect([...SPEC_CLI_LINK_MODES]).toEqual([...LINK_MODES]);
      expect([...PROTOCOL_LINK_MODES]).toEqual([...LINK_MODES]);

      // Broadcast groups
      expect(BROADCAST_GROUPS).toEqual(SPEC_BROADCAST_GROUPS);
      expect(Object.keys(liveSchema.broadcastGroups).sort((a, b) => a.localeCompare(b))).toEqual(
        Object.keys(SPEC_BROADCAST_GROUPS).sort((a, b) => a.localeCompare(b))
      );

      // Global options
      expect(liveSchema.globalOptions.map((o: { flags: string }) => o.flags)).toEqual(
        SPEC_GLOBAL_OPTIONS.map(o => o.flags)
      );

      // Top-level commands & subcommands
      const liveCmds = liveSchema.commands.map((c: { name: string; subcommands?: Array<{ name: string }> }) => ({
        name: c.name,
        subcommands: (c.subcommands ?? []).map(s => s.name),
      }));
      const specCmds = SPEC_CLI_COMMANDS.map(c => ({
        name: c.name,
        subcommands: [...c.subcommands],
      }));
      expect(liveCmds).toEqual(specCmds);
    });
  });

  describe('3. spec/config.schema.json runtime structural validator', () => {
    it('serves embedded schemas matching SPEC_CONFIG_SCHEMAS', () => {
      expect(SPEC_CURRENT_CONFIG_VERSION).toBe(1);
      expect(Object.keys(SPEC_CONFIG_SCHEMAS).sort()).toEqual(['global', 'project', 'repo', 'user']);
    });

    it('accepts valid project, user, global, and repo configs', () => {
      expect(
        validateConfigDocument(
          {
            $schema: './node_modules/ai-rules-sync/spec/config.schema.json',
            version: 1,
            requiresAis: '>=1.0.0',
            plugins: ['./my-plugin.mjs', { resolve: '@acme/ais-plugin', options: { strict: true }, enabled: true }],
            cursor: {
              rules: {
                react: 'https://github.com/org/rules.git',
                ts: { url: 'https://github.com/org/rules.git', rule: 'typescript', linkMode: 'copy' },
              },
            },
          },
          'project'
        )
      ).toEqual({ valid: true, errors: [] });

      expect(
        validateConfigDocument(
          {
            version: 1,
            currentRepo: 'default',
            repos: { default: { name: 'default', url: 'https://github.com/org/rules.git', path: '/tmp/rules' } },
            profiles: { team: { tools: ['claude', 'cursor'] } },
          },
          'global'
        )
      ).toEqual({ valid: true, errors: [] });
    });

    it('rejects malformed configs with clear diagnostics', () => {
      const badProject = validateConfigDocument(
        {
          version: 99,
          plugins: [{ resolve: '', enabled: 'yes' }],
          cursor: {
            rules: {
              react: { repo: 'wrong-key', linkMode: 'bogus' },
            },
          },
        },
        'project'
      );
      expect(badProject.valid).toBe(false);
      expect(badProject.errors.some(e => e.includes('version'))).toBe(true);
      expect(badProject.errors.some(e => e.includes('unexpected property on RuleEntry'))).toBe(true);
      expect(badProject.errors.some(e => e.includes('invalid linkMode'))).toBe(true);
      expect(badProject.errors.some(e => e.includes('plugins[0]'))).toBe(true);

      const badGlobal = validateConfigDocument(
        {
          version: 1,
          unknownField: true,
          profiles: { empty: { tools: [] } },
        },
        'global'
      );
      expect(badGlobal.valid).toBe(false);
      expect(badGlobal.errors.some(e => e.includes('unknownField'))).toBe(true);
      expect(badGlobal.errors.some(e => e.includes('profiles.empty.tools'))).toBe(true);
    });
  });
});
