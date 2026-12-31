import fs from 'fs-extra';
import path from 'path';
import { SourceResolver, ResolvedSource, ResolveConfig } from '../types.js';

function assertSafeSourcePath(sourceDir: string, name: string): string {
    if (name.includes('\0')) {
        throw new Error(`Invalid source name containing null byte: "${name}"`);
    }
    const resolvedBase = path.resolve(sourceDir);
    const resolvedTarget = path.resolve(resolvedBase, name);
    const rel = path.relative(resolvedBase, resolvedTarget);
    if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
        throw new Error(`Source path "${name}" escapes source directory "${resolvedBase}"`);
    }
    return resolvedTarget;
}

/**
 * SourceResolver backed by a local directory (foundation for Stow-style management).
 * Unlike GitRepoSource, this has no git dependency.
 */
export class FileSystemSource implements SourceResolver {
    constructor(private sourceDir: string) {}

    async resolve(name: string, _config: ResolveConfig = {}): Promise<ResolvedSource> {
        const filePath = assertSafeSourcePath(this.sourceDir, name);
        if (!await fs.pathExists(filePath)) {
            throw new Error(`"${name}" not found in ${this.sourceDir}`);
        }
        return { name, path: filePath };
    }

    async list(_config: ResolveConfig = {}): Promise<string[]> {
        if (!await fs.pathExists(this.sourceDir)) {
            return [];
        }
        return fs.readdir(this.sourceDir);
    }

    async destinationPath(name: string): Promise<string> {
        return assertSafeSourcePath(this.sourceDir, name);
    }
}
