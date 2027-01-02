/**
 * Shared action plan item type returned by dry-run and orchestration commands.
 */
export interface ActionPlanItem {
  op: 'link' | 'unlink' | 'write-config' | 'ignore' | 'clone' | 'pull' | 'commit' | 'mkdir' | 'skip' | 'conflict' | 'error';
  tool?: string;
  subtype?: string;
  entry?: string;
  sourcePath?: string;
  targetPath?: string;
  status: 'will-do' | 'done' | 'noop' | 'skip' | 'conflict' | 'error';
  reason?: string;
}
