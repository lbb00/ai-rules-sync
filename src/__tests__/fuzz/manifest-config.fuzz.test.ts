import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';
import {
    mergeCombined,
    mergeLayeredConfigs,
    normalizeConfig,
    getAtPath,
    ensureAtPath,
    deleteAtPath,
    isSourceNameConfigured,
    getRuleSection,
    getEntryConfig,
    resolveSourceDir,
    getCombinedProjectConfig,
    type ProjectConfig,
    type RuleEntry,
    type RepoSourceConfig,
} from '../../project-config.js';
import { assertSupportedConfigVersion, CURRENT_CONFIG_VERSION } from '../../config-schema.js';
import { parseManifestSection } from '../../plugin/ai-rules-sync-manifest.js';
import { JsonManifest } from '../../dotany/manifest/json.js';

const RESERVED_TOP_KEYS = new Set(['version', 'requiresAis', 'rootPath', 'sourceDir', '__proto__', 'constructor', 'prototype']);
const UNSAFE_KEYS = ['__proto__', 'constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty'];

// Safe identifier generator for tool/subtype/entry names
const safeKeyArb = fc
    .string({ minLength: 1, maxLength: 16 })
    .filter(s => /^[a-zA-Z0-9._-]+$/.test(s) && !RESERVED_TOP_KEYS.has(s) && !UNSAFE_KEYS.includes(s));

const ruleEntryArb: fc.Arbitrary<RuleEntry> = fc.oneof(
    fc.webUrl(),
    fc.record({
        url: fc.webUrl(),
        rule: fc.option(safeKeyArb, { nil: undefined }),
        targetDir: fc.option(
            fc.array(safeKeyArb, { minLength: 1, maxLength: 3 }).map(parts => parts.join('/')),
            { nil: undefined }
        ),
    }).map(obj => {
        const clean: { url: string; rule?: string; targetDir?: string } = { url: obj.url };
        if (obj.rule !== undefined) clean.rule = obj.rule;
        if (obj.targetDir !== undefined) clean.targetDir = obj.targetDir;
        return clean;
    })
);

const subtypeMapArb = fc.dictionary(safeKeyArb, fc.dictionary(safeKeyArb, ruleEntryArb, { maxKeys: 5 }), { maxKeys: 4 });

const projectConfigArb: fc.Arbitrary<ProjectConfig> = fc
    .dictionary(safeKeyArb, subtypeMapArb, { maxKeys: 4 })
    .map(tools => ({ version: CURRENT_CONFIG_VERSION, ...tools }) as ProjectConfig);

describe('Fuzz: Manifest & 3-Layer Config Parser', () => {
    let tmpDir: string;

    beforeEach(async () => {
        tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ais-fuzz-cfg-'));
    });

    afterEach(async () => {
        await fs.remove(tmpDir);
    });

    it('enforces 3-layer config merge precedence: local (private) > project (shared) > user (global)', () => {
        fc.assert(
            fc.property(
                projectConfigArb,
                projectConfigArb,
                projectConfigArb,
                safeKeyArb,
                safeKeyArb,
                safeKeyArb,
                ruleEntryArb,
                ruleEntryArb,
                ruleEntryArb,
                (userBase, projBase, localBase, tool, subtype, key, userVal, projVal, localVal) => {
                    const user: ProjectConfig = {
                        ...userBase,
                        [tool]: { ...(userBase[tool] as Record<string, Record<string, RuleEntry>> || {}), [subtype]: { [key]: userVal } },
                    };
                    const project: ProjectConfig = {
                        ...projBase,
                        [tool]: { ...(projBase[tool] as Record<string, Record<string, RuleEntry>> || {}), [subtype]: { [key]: projVal } },
                    };
                    const local: ProjectConfig = {
                        ...localBase,
                        [tool]: { ...(localBase[tool] as Record<string, Record<string, RuleEntry>> || {}), [subtype]: { [key]: localVal } },
                    };

                    // All 3 present -> local wins
                    const mergedAll = mergeLayeredConfigs(user, project, local);
                    expect(getEntryConfig(mergedAll, tool, subtype, key)).toEqual(localVal);

                    // Only user + project -> project wins
                    const mergedUP = mergeLayeredConfigs(user, project, { version: 1 });
                    expect(getEntryConfig(mergedUP, tool, subtype, key)).toEqual(projVal);

                    // Only user -> user wins
                    const mergedU = mergeLayeredConfigs(user, { version: 1 }, { version: 1 });
                    expect(getEntryConfig(mergedU, tool, subtype, key)).toEqual(userVal);
                }
            ),
            { numRuns: 300 }
        );
    });

    it('mergeCombined is associative, idempotent, deterministic, and non-mutating on dependency maps', () => {
        fc.assert(
            fc.property(projectConfigArb, projectConfigArb, projectConfigArb, (a, b, c) => {
                const snapA = structuredClone(a);
                const snapB = structuredClone(b);
                const snapC = structuredClone(c);

                // Associativity: (a ⊕ b) ⊕ c === a ⊕ (b ⊕ c)
                const left = mergeCombined(mergeCombined(a, b), c);
                const right = mergeCombined(a, mergeCombined(b, c));
                expect(left).toEqual(right);

                // Idempotency: a ⊕ a === a
                expect(mergeCombined(a, a)).toEqual(a);

                // Determinism
                expect(mergeCombined(a, b)).toEqual(mergeCombined(a, b));

                // Identity with empty config
                expect(mergeCombined({ version: CURRENT_CONFIG_VERSION }, a)).toEqual(a);
                expect(mergeCombined(a, { version: CURRENT_CONFIG_VERSION })).toEqual(a);

                // No mutation of inputs
                expect(a).toEqual(snapA);
                expect(b).toEqual(snapB);
                expect(c).toEqual(snapC);
            }),
            { numRuns: 300 }
        );
    });

    it('enforces 4-tier resolveSourceDir precedence: override > explicit > wildcard > default', () => {
        fc.assert(
            fc.property(
                safeKeyArb,
                safeKeyArb,
                safeKeyArb,
                safeKeyArb,
                safeKeyArb,
                safeKeyArb,
                (tool, subtype, overrideDir, explicitDir, wildDir, defaultDir) => {
                    const repoWithBoth: RepoSourceConfig = {
                        [tool]: { [subtype]: explicitDir },
                        '*': { [subtype]: wildDir },
                    };
                    const repoWildOnly: RepoSourceConfig = {
                        '*': { [subtype]: wildDir },
                    };

                    // Tier 1: override wins over explicit & wildcard
                    const r1 = resolveSourceDir(repoWithBoth, tool, subtype, defaultDir, { [tool]: { [subtype]: overrideDir } });
                    expect(r1).toEqual({ dir: overrideDir, origin: 'override' });

                    // Tier 2: explicit wins over wildcard
                    const r2 = resolveSourceDir(repoWithBoth, tool, subtype, defaultDir);
                    expect(r2).toEqual({ dir: explicitDir, origin: 'explicit' });

                    // Tier 3: wildcard wins over default
                    const r3 = resolveSourceDir(repoWildOnly, tool, subtype, defaultDir);
                    expect(r3).toEqual({ dir: wildDir, origin: 'wildcard' });

                    // Tier 4: default fallback
                    const r4 = resolveSourceDir({}, tool, subtype, defaultDir);
                    expect(r4).toEqual({ dir: defaultDir, origin: 'default' });
                }
            ),
            { numRuns: 300 }
        );
    });

    it('resists prototype pollution & inherited Object.prototype keys across config helpers', () => {
        fc.assert(
            fc.property(
                fc.constantFrom(...UNSAFE_KEYS),
                safeKeyArb,
                safeKeyArb,
                (unsafeKey, tool, subtype) => {
                    const empty: ProjectConfig = { version: 1 };
                    expect(isSourceNameConfigured({}, unsafeKey)).toBe(false);
                    expect(deleteAtPath(empty, [tool, subtype], unsafeKey)).toBe(false);
                    expect(getAtPath(empty, [unsafeKey])).toBeUndefined();
                    expect(getEntryConfig(empty, tool, subtype, unsafeKey)).toBeUndefined();
                    expect(getRuleSection(empty, [unsafeKey, subtype])).toEqual({});

                    // mergeCombined strips __proto__/constructor/prototype keys
                    const malicious = JSON.parse(`{"version":1,"__proto__":{"polluted":true},"cursor":{"rules":{"__proto__":"bad","ok":"https://example.com"}}}`);
                    const merged = mergeCombined(malicious, empty);
                    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
                    const cursorRules = getRuleSection(merged, ['cursor', 'rules']);
                    expect(Object.prototype.hasOwnProperty.call(cursorRules, '__proto__')).toBe(false);
                    expect(cursorRules.ok).toBe('https://example.com');
                }
            ),
            { numRuns: 100 }
        );
    });

    it('handles adversarial / non-plain-object values in mergeCombined, normalizeConfig, and parseManifestSection without crashing', () => {
        fc.assert(
            fc.property(
                fc.anything({ maxDepth: 3 }),
                fc.anything({ maxDepth: 3 }),
                (a, b) => {
                    // mergeCombined never throws and never turns strings into char-index objects
                    const merged = mergeCombined(a as ProjectConfig, b as ProjectConfig);
                    expect(typeof merged).toBe('object');
                    expect(merged).not.toBeNull();

                    // normalizeConfig never throws on plain objects
                    if (typeof a === 'object' && a !== null && !Array.isArray(a)) {
                        const norm = normalizeConfig(a as Record<string, unknown>);
                        expect(typeof norm).toBe('object');
                    }

                    // parseManifestSection handles arbitrary section values cleanly
                    if (typeof a === 'object' && a !== null && !Array.isArray(a)) {
                        const parsed = parseManifestSection(a as Record<string, RuleEntry>);
                        expect(typeof parsed).toBe('object');
                    }
                }
            ),
            { numRuns: 300 }
        );
    });

    it('rejects invalid config versions cleanly', () => {
        fc.assert(
            fc.property(
                fc.oneof(
                    fc.integer({ max: 0 }),
                    fc.integer({ min: CURRENT_CONFIG_VERSION + 1, max: 1000 }),
                    fc.double({ noInteger: true, noNaN: false }),
                    fc.string(),
                    fc.boolean(),
                    fc.constant(null)
                ),
                (badVersion) => {
                    expect(() =>
                        assertSupportedConfigVersion({ version: badVersion }, 'test.json')
                    ).toThrow();
                }
            ),
            { numRuns: 200 }
        );
    });

    it('rejects malformed JSON and non-object JSON roots when reading project configs & JsonManifest', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.oneof(
                    fc.constant('null'),
                    fc.constant('[]'),
                    fc.constant('[1, 2, 3]'),
                    fc.constant('"just a string"'),
                    fc.constant('42'),
                    fc.constant('true'),
                    fc.constant('{invalid json'),
                    fc.constant('{"version": 1,'),
                    fc.string().filter(s => {
                        try {
                            const v = JSON.parse(s);
                            return typeof v !== 'object' || v === null || Array.isArray(v);
                        } catch {
                            return true;
                        }
                    })
                ),
                async (rawPayload) => {
                    const subDir = await fs.mkdtemp(path.join(tmpDir, 'bad-'));
                    const cfgPath = path.join(subDir, 'ai-rules-sync.json');
                    await fs.writeFile(cfgPath, rawPayload, 'utf8');
                    await expect(getCombinedProjectConfig(subDir)).rejects.toThrow();

                    const manifest = new JsonManifest(cfgPath);
                    await expect(manifest.readAll()).rejects.toThrow();
                }
            ),
            { numRuns: 100 }
        );
    });

    it('ensureAtPath rejects unsafe prototype keys', () => {
        for (const bad of ['__proto__', 'constructor', 'prototype']) {
            expect(() => ensureAtPath({}, [bad, 'rules'])).toThrow(/Unsafe config key/);
            expect(() => ensureAtPath({}, ['cursor', bad])).toThrow(/Unsafe config key/);
        }
    });

    it('handles weird unicode keys, trailing slashes in targetDir, and conflicting entries across layers', () => {
        const unicodeKeyArb = fc.oneof(
            fc.constantFrom('规则-中文', 'regla-español', '🚀-skill', 'e\u0301-combining', 'rtl-\u200f-name'),
            fc.string({ minLength: 1, maxLength: 16 }).filter(s => !UNSAFE_KEYS.includes(s) && !RESERVED_TOP_KEYS.has(s) && !s.includes('\0'))
        );
        fc.assert(
            fc.property(
                unicodeKeyArb,
                fc.webUrl(),
                fc.webUrl(),
                fc.constantFrom('.cursor/rules/', '.cursor/rules///', './custom/dir/', 'sub//nested/'),
                (key, sharedUrl, localUrl, rawTargetDir) => {
                    const shared: ProjectConfig = {
                        version: 1,
                        cursor: { rules: { [key]: { url: sharedUrl, targetDir: rawTargetDir } } },
                    };
                    const local: ProjectConfig = {
                        version: 1,
                        cursor: { rules: { [key]: { url: localUrl, targetDir: rawTargetDir } } },
                    };
                    const merged = mergeCombined(shared, local);
                    const entry = getEntryConfig(merged, 'cursor', 'rules', key);
                    expect(entry).toEqual({ url: localUrl, targetDir: rawTargetDir });

                    const parsed = parseManifestSection(getRuleSection(merged, ['cursor', 'rules']));
                    expect(parsed[key]?.meta?.repoUrl).toBe(localUrl);
                }
            ),
            { numRuns: 200 }
        );
    });
});
