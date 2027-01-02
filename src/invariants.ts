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
