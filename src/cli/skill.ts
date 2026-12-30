/**
 * `ais skill` — output or install the bundled SKILL.md for AI coding agents.
 */

import path from 'path';
import fs from 'fs-extra';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function getBundledSkillPath(): string {
  // Works from both src/cli/skill.ts and dist/cli/skill.js
  return path.resolve(__dirname, '..', '..', 'skills', 'ais', 'SKILL.md');
}

export async function readBundledSkill(): Promise<{ path: string; content: string }> {
  const skillPath = getBundledSkillPath();
  const content = await fs.readFile(skillPath, 'utf-8');
  return { path: skillPath, content };
}

export async function installBundledSkill(
  targetDir: string,
  options: { dryRun?: boolean } = {}
): Promise<{ targetPath: string; changed: boolean; dryRun: boolean }> {
  const { content } = await readBundledSkill();
  const resolved = path.resolve(targetDir);
  const targetPath = resolved.endsWith('SKILL.md') ? resolved : path.join(resolved, 'SKILL.md');

  let existing: string | null = null;
  if (await fs.pathExists(targetPath)) {
    existing = await fs.readFile(targetPath, 'utf-8');
  }

  const changed = existing !== content;

  if (!options.dryRun && changed) {
    await fs.ensureDir(path.dirname(targetPath));
    await fs.writeFile(targetPath, content, 'utf-8');
  }

  return {
    targetPath,
    changed,
    dryRun: Boolean(options.dryRun),
  };
}
