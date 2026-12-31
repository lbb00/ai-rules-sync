/**
 * Repository lifecycle commands (check, update, init) barrel.
 * Implementation is split into cohesive modules under src/commands/lifecycle/.
 */

export type {
  CheckOptions,
  CheckResult,
  InitOptions,
  InitResult,
  RepoCheckEntry,
  UpdateAction,
  UpdateEntry,
  UpdateResult,
} from './lifecycle/types.js';
export { checkRepositories } from './lifecycle/check.js';
export { updateRepositories } from './lifecycle/update.js';
export { initRulesRepository } from './lifecycle/init.js';
