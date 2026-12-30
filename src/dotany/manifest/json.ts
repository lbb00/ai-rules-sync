import fs from 'fs-extra';
import path from 'path';
import { ManifestStore, ManifestEntry } from '../types.js';

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Generic JSON-based ManifestStore.
 * Supports optional namespace for multi-tool manifests.
 *
 * File structure with namespace:    { [namespace]: { [alias]: ManifestEntry } }
 * File structure without namespace: { [alias]: ManifestEntry }
 */
export class JsonManifest implements ManifestStore {
    constructor(
        private filePath: string,
        private namespace?: string
    ) {
        if (namespace !== undefined && UNSAFE_KEYS.has(namespace)) {
            throw new Error(`Unsafe manifest namespace "${namespace}" is not allowed.`);
        }
    }

    async readAll(): Promise<Record<string, ManifestEntry>> {
        if (!await fs.pathExists(this.filePath)) return {};
        const raw = await fs.readJson(this.filePath);
        if (!isPlainObject(raw)) {
            throw new Error(`Manifest file "${this.filePath}" must contain a JSON object.`);
        }
        const section = this.namespace
            ? (Object.prototype.hasOwnProperty.call(raw, this.namespace) ? raw[this.namespace] : undefined)
            : raw;
        if (!isPlainObject(section)) return {};
        const clean: Record<string, ManifestEntry> = {};
        for (const [k, v] of Object.entries(section)) {
            if (!UNSAFE_KEYS.has(k)) {
                clean[k] = v as ManifestEntry;
            }
        }
        return clean;
    }

    async write(key: string, value: ManifestEntry): Promise<void> {
        if (UNSAFE_KEYS.has(key)) {
            throw new Error(`Unsafe manifest key "${key}" is not allowed.`);
        }
        let raw: Record<string, unknown> = {};
        if (await fs.pathExists(this.filePath)) {
            const loaded = await fs.readJson(this.filePath);
            if (!isPlainObject(loaded)) {
                throw new Error(`Manifest file "${this.filePath}" must contain a JSON object.`);
            }
            raw = loaded;
        }
        if (this.namespace) {
            if (!isPlainObject(raw[this.namespace])) {
                raw[this.namespace] = {};
            }
            (raw[this.namespace] as Record<string, unknown>)[key] = value;
        } else {
            raw[key] = value;
        }
        await fs.ensureDir(path.dirname(this.filePath));
        await fs.writeJson(this.filePath, raw, { spaces: 2 });
    }

    async delete(key: string): Promise<void> {
        if (UNSAFE_KEYS.has(key)) return;
        if (!await fs.pathExists(this.filePath)) return;
        const raw = await fs.readJson(this.filePath);
        if (!isPlainObject(raw)) {
            throw new Error(`Manifest file "${this.filePath}" must contain a JSON object.`);
        }
        if (this.namespace) {
            const ns = raw[this.namespace];
            if (isPlainObject(ns) && Object.prototype.hasOwnProperty.call(ns, key)) {
                delete ns[key];
            }
        } else if (Object.prototype.hasOwnProperty.call(raw, key)) {
            delete raw[key];
        }
        await fs.writeJson(this.filePath, raw, { spaces: 2 });
    }
}
