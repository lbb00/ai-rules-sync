/-!
# SyncModel: Formal verification of the 1.0 sync & rollback state machine
Models `DotfileManager` (`src/dotany/manager.ts`) and `linkEntry`/`unlinkEntry` (`src/sync-engine.ts`).
Proves:
  1. Exact state restoration on sync-then-rollback (both `add` and `import`).
  2. Idempotency of `apply` on the abstract filesystem.
  3. Unmanaged user file preservation across `apply`, `add`, `remove`, and `unstow`.
  4. Zero orphan managed links after `unstow` when manifest tracks all managed links.
-/

namespace AiRulesSync

/-- State of a single filesystem target path slot. -/
inductive SlotState (Content Src : Type) where
  | empty : SlotState Content Src
  | userFile (content : Content) : SlotState Content Src
  | brokenLink : SlotState Content Src
  | managedLink (src : Src) : SlotState Content Src
  deriving DecidableEq

/-- Abstract sync engine state: filesystem map + manifest map. -/
structure EngineState (Slot Content Src : Type) where
  fs : Slot → SlotState Content Src
  manifest : Slot → Option Src

/-- Pointwise function update. -/
def update {α β : Type} [DecidableEq α] (f : α → β) (k : α) (v : β) : α → β :=
  fun x => if x = k then v else f x

/-- Reconcile one slot according to its manifest entry without ever touching a user file. -/
def applySlot {Content Src : Type}
    (cur : SlotState Content Src) (m : Option Src) : SlotState Content Src :=
  match cur, m with
  | .userFile c, _ => .userFile c
  | _, some src    => .managedLink src
  | other, none    => other

/-- `DotfileManager.apply()`: idempotently apply all manifest entries to the filesystem. -/
def applyState {Slot Content Src : Type}
    (st : EngineState Slot Content Src) : EngineState Slot Content Src :=
  { fs := fun s => applySlot (st.fs s) (st.manifest s)
    manifest := st.manifest }

/-- Theorem 1: `applyState` is strictly idempotent on any abstract filesystem and manifest. -/
theorem applyState_idempotent {Slot Content Src : Type}
    (st : EngineState Slot Content Src) :
    applyState (applyState st) = applyState st := by
  cases st with
  | mk fs manifest =>
    simp only [applyState]
    congr 1
    funext s
    cases hfs : fs s <;> cases hm : manifest s <;> simp [applySlot]

/-- Theorem 2: `applyState` never destroys or modifies an unmanaged user file. -/
theorem applyState_preserves_userFile {Slot Content Src : Type}
    (st : EngineState Slot Content Src) (s : Slot) (c : Content)
    (h : st.fs s = .userFile c) :
    (applyState st).fs s = .userFile c := by
  simp [applyState, applySlot, h]

/-- Step 1 of transactional `add`: creates/updates symlink unless a real user file conflicts. -/
def addBegin {Slot Content Src : Type} [DecidableEq Slot]
    (st : EngineState Slot Content Src) (s : Slot) (src : Src) : EngineState Slot Content Src :=
  match st.fs s with
  | .userFile _ => st
  | _           => { st with fs := update st.fs s (.managedLink src) }

/-- Rollback of `add` when `manifest.write` fails: restores pre-op filesystem slot. -/
def addRollback {Slot Content Src : Type} [DecidableEq Slot]
    (pre : EngineState Slot Content Src) (s : Slot)
    (mid : EngineState Slot Content Src) : EngineState Slot Content Src :=
  { fs := update mid.fs s (pre.fs s)
    manifest := mid.manifest }

/-- Theorem 3: Sync-then-rollback on `add` restores the EXACT pre-operation state. -/
theorem addRollback_exact_restoration {Slot Content Src : Type} [DecidableEq Slot]
    (st : EngineState Slot Content Src) (s : Slot) (src : Src) :
    addRollback st s (addBegin st s src) = st := by
  cases st with
  | mk fs manifest =>
    cases hfs : fs s <;> simp [addBegin, addRollback, hfs] <;>
    · funext x
      by_cases hx : x = s
      · subst hx; simp [update, hfs]
      · simp [update, hx]

/-- Step 1 of transactional `import`: removes user file after copying to source. -/
def importBegin {Slot Content Src : Type} [DecidableEq Slot]
    (st : EngineState Slot Content Src) (s : Slot) : EngineState Slot Content Src :=
  { st with fs := update st.fs s .empty }

/-- Rollback of `import` on failure: restores the original user file content. -/
def importRollback {Slot Content Src : Type} [DecidableEq Slot]
    (s : Slot) (c : Content)
    (mid : EngineState Slot Content Src) : EngineState Slot Content Src :=
  { mid with fs := update mid.fs s (.userFile c) }

/-- Theorem 4: Failed `import` rolled back restores the EXACT pre-import state. -/
theorem importRollback_exact_restoration {Slot Content Src : Type} [DecidableEq Slot]
    (st : EngineState Slot Content Src) (s : Slot) (c : Content)
    (hUser : st.fs s = .userFile c) :
    importRollback s c (importBegin st s) = st := by
  cases st with
  | mk fs manifest =>
    simp only [importBegin, importRollback]
    congr 1
    funext x
    by_cases hx : x = s
    · subst hx; simpa [update] using hUser.symm
    · simp [update, hx]

/-- `DotfileManager.remove(s)`: removes symlinks only, never a real user file. -/
def removeSlot {Slot Content Src : Type} [DecidableEq Slot]
    (st : EngineState Slot Content Src) (s : Slot) : EngineState Slot Content Src :=
  let nextFs :=
    match st.fs s with
    | .userFile _ => st.fs
    | _           => update st.fs s .empty
  { fs := nextFs, manifest := update st.manifest s none }

/-- Theorem 5: `removeSlot` never deletes or alters an unmanaged user file. -/
theorem removeSlot_preserves_userFile {Slot Content Src : Type} [DecidableEq Slot]
    (st : EngineState Slot Content Src) (s target : Slot) (c : Content)
    (hUser : st.fs s = .userFile c) :
    (removeSlot st target).fs s = .userFile c := by
  unfold removeSlot
  cases hT : st.fs target with
  | userFile _ => exact hUser
  | empty | brokenLink | managedLink _ =>
    by_cases hEq : s = target
    · subst hEq; rw [hUser] at hT; cases hT
    · simp [update, hEq, hUser]

/-- `DotfileManager.unstow()`: removes all manifest-tracked symlinks, preserves user files. -/
def unstowState {Slot Content Src : Type}
    (st : EngineState Slot Content Src) : EngineState Slot Content Src :=
  { fs := fun s =>
      match st.manifest s, st.fs s with
      | some _, .userFile c => .userFile c
      | some _, _           => .empty
      | none,   other       => other
    manifest := fun _ => none }

/-- Theorem 6: `unstowState` never destroys an unmanaged user file. -/
theorem unstowState_preserves_userFile {Slot Content Src : Type}
    (st : EngineState Slot Content Src) (s : Slot) (c : Content)
    (hUser : st.fs s = .userFile c) :
    (unstowState st).fs s = .userFile c := by
  cases hm : st.manifest s <;> simp [unstowState, hm, hUser]

/-- Predicate: every managed symlink on disk is tracked in the manifest (NoOrphanManagedLinks). -/
def NoOrphanManagedLinks {Slot Content Src : Type}
    (st : EngineState Slot Content Src) : Prop :=
  ∀ s src, st.fs s = .managedLink src → st.manifest s = some src

/-- Theorem 7: After `unstowState` on a consistent state, ZERO managed symlinks remain. -/
theorem unstowState_no_managed_links {Slot Content Src : Type}
    (st : EngineState Slot Content Src)
    (hClean : NoOrphanManagedLinks st) :
    ∀ s src, (unstowState st).fs s ≠ .managedLink src := by
  intro s src hEq
  cases hfs : st.fs s with
  | managedLink src' =>
    have hm := hClean s src' hfs
    simp [unstowState, hm, hfs] at hEq
  | empty =>
    cases hm : st.manifest s <;> simp [unstowState, hm, hfs] at hEq
  | brokenLink =>
    cases hm : st.manifest s <;> simp [unstowState, hm, hfs] at hEq
  | userFile c =>
    cases hm : st.manifest s <;> simp [unstowState, hm, hfs] at hEq

end AiRulesSync
