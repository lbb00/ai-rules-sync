import type { ActionPlanItem } from '../../action-plan.js';

export type CheckStatus =
  | 'up-to-date'
  | 'update-available'
  | 'ahead'
  | 'diverged'
  | 'no-upstream'
  | 'no-default-branch'
  | 'missing-local'
  | 'not-configured'
  | 'error';

export interface RepoCheckEntry {
  repoUrl: string;
  repoName?: string;
  localPath?: string;
  status: CheckStatus;
  ahead: number;
  behind: number;
  currentCommit?: string;
  upstreamRef?: string;
  message?: string;
}

export interface CheckResult {
  scope: 'project' | 'user';
  total: number;
  updateAvailable: number;
  entries: RepoCheckEntry[];
}

export interface CheckOptions {
  projectPath: string;
  user?: boolean;
  fetch?: boolean;
  target?: string;
}

export type UpdateAction = 'updated' | 'unchanged' | 'would-update' | 'would-clone' | 'error';

export interface UpdateEntry {
  repoUrl: string;
  repoName: string;
  localPath: string;
  action: UpdateAction;
  beforeCommit?: string;
  afterCommit?: string;
  message?: string;
}

export interface UpdateResult {
  scope: 'project' | 'user';
  dryRun: boolean;
  total: number;
  updated: number;
  unchanged: number;
  failed: number;
  reinstalled: boolean;
  entries: UpdateEntry[];
}

export interface InitOptions {
  cwd: string;
  name?: string;
  force?: boolean;
  createDirs?: boolean;
  dryRun?: boolean;
  only?: string[];
  exclude?: string[];
}

export interface InitResult {
  projectPath: string;
  configPath: string;
  createdDirectories: string[];
  changed: boolean;
  dryRun: boolean;
  actions: ActionPlanItem[];
}

