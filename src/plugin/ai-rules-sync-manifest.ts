import { ManifestStore, ManifestEntry, type LinkMode } from '../dotany/types.js';
import { getCombinedProjectConfig, getConfigSectionWithFallback, addDependencyGeneric, removeDependencyGeneric } from '../project-config.js';
import type { ProjectConfig, RuleEntry } from '../project-config.js';

/** Shared by AiRulesSyncManifest and UserRulesSyncManifest — both store entries in the same tool.subtype.entry shape. */
export function parseManifestSection(section: Record<string, RuleEntry>): Record<string, ManifestEntry> {
    if (Object.keys(section).length === 0) return {};

    const result: Record<string, ManifestEntry> = {};
    for (const [key, value] of Object.entries(section)) {
        if (typeof value === 'string') {
            result[key] = {
                sourceName: key,
                meta: { repoUrl: value },
            };
        } else if (value && typeof value === 'object') {
            const entry = value as { url: string; rule?: string; targetDir?: string; linkMode?: string };
            result[key] = {
                sourceName: entry.rule || key,
                meta: {
                    repoUrl: entry.url,
                    ...(entry.targetDir ? { targetDir: entry.targetDir } : {}),
                    ...(entry.rule && entry.rule !== key ? { alias: key } : {}),
                    ...(entry.linkMode ? { linkMode: entry.linkMode } : {}),
                },
            };
        }
    }
    return result;
}

/**
 * ManifestStore implementation that reads/writes ai-rules-sync.json.
 * Migrated from project-config.ts dependency management logic.
 */
export class AiRulesSyncManifest implements ManifestStore {
    constructor(
        private projectPath: string,
        private configPath: string[],
        private isLocal: boolean = false
    ) {}

    async readAll(): Promise<Record<string, ManifestEntry>> {
        const config = await getCombinedProjectConfig(this.projectPath);
        const [topLevel, subLevel] = this.configPath;
        const section = getConfigSectionWithFallback(config, topLevel, subLevel);
        return parseManifestSection(section);
    }

    async write(key: string, value: ManifestEntry): Promise<void> {
        const repoUrl = value.meta?.repoUrl as string;
        const originalName = value.sourceName;
        const alias = value.meta?.alias as string | undefined;
        const targetDir = value.meta?.targetDir as string | undefined;
        const linkMode = value.meta?.linkMode as LinkMode | undefined;

        await addDependencyGeneric(
            this.projectPath,
            this.configPath,
            originalName,
            repoUrl,
            key !== originalName ? key : alias,
            this.isLocal,
            targetDir,
            linkMode
        );
    }

    async delete(key: string): Promise<void> {
        await removeDependencyGeneric(this.projectPath, this.configPath, key);
    }
}
