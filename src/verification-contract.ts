/**
 * Single source of truth for shared enumerations, constants, and runtime invariant hooks
 * checked mechanically against TLA+ (verification/tla/*.tla) and Lean 4 (verification/lean/AiRulesSync/*.lean)
 * by scripts/check-model-conformance.mjs.
 */

import { ExitCode, type ExitCodeValue } from './cli/errors.js';
import type { EffectiveLinkMode, LinkMode } from './dotany/types.js';
import type { TargetClassification } from './dotany/manager.js';

export const LINK_MODES: readonly LinkMode[] = [
  'auto',
  'symlink',
  'junction',
  'hardlink',
  'copy',
] as const;

export const EFFECTIVE_LINK_MODES: readonly EffectiveLinkMode[] = [
  'symlink',
  'junction',
  'hardlink',
  'copy',
] as const;

export const TARGET_CLASSIFICATIONS: readonly TargetClassification['kind'][] = [
  'missing',
  'symlink',
  'hardlink',
  'managed-clean',
  'managed-modified',
  'unmanaged',
] as const;

export const TLA_SYNC_ENGINE_PHASES = [
  'Idle',
  'AddingLink',
  'ImportingRemoved',
  'Applying',
] as const;

export const TLA_DOTFILE_ANY_PHASES = [
  'Idle',
  'AddingLink',
  'ImportingCopy',
  'ImportingWithBackup',
  'Applying',
] as const;

export const TLA_DOTFILE_ANY_SLOT_KINDS = [
  'Empty',
  'UserFile',
  'BrokenLink',
  'Link',
  'Hardlink',
  'CleanManagedCopy',
  'UserModifiedCopy',
] as const;

/** Config merge precedence from highest to lowest (matches Lean mergeThreeLayer). */
export const MERGE_PRECEDENCE_ORDER = ['local', 'project', 'user'] as const;

/** Source-dir resolution precedence from highest to lowest (matches Lean resolveSourceDir). */
export const SOURCE_DIR_PRECEDENCE_ORDER = ['override', 'explicit', 'wildcard', 'default'] as const;

/** Lean HardlinkClass inductive constructors. */
export const LEAN_HARDLINK_CLASSES = ['liveHardlink', 'unmanaged'] as const;

/** Canonical CLI semantic exit codes (re-exported from src/cli/errors.ts). */
export const VERIFICATION_EXIT_CODES: Readonly<Record<keyof typeof ExitCode, ExitCodeValue>> = ExitCode;

/**
 * Runtime invariant assertion hook.
 * Zero-cost no-op unless AIS_VERIFY_INVARIANTS=1 is set (enabled in fuzz & conformance tests).
 */
export function assertInvariant(condition: boolean, invariantName: string, detail?: string): void {
  if (process.env.AIS_VERIFY_INVARIANTS !== '1') return;
  if (!condition) {
    throw new Error(
      `[AIS_INVARIANT_VIOLATION] ${invariantName}${detail ? `: ${detail}` : ''}`
    );
  }
}
