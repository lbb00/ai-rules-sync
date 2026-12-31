/-!
# DotfileAny: Formal verification of general `dotfile` / `any` mode
Models `DotfileManager` (`src/dotany/manager.ts`), `FileSystemSource` (`src/dotany/sources/filesystem.ts`),
and `assertSafeTargetPath` (including lexical traversal checks, absolute-path rejection, null-byte
rejection, symlinked-parent-directory realpath boundary checks, backup-and-rollback on `import`,
and idempotent `apply` / clean `unstow`).
-/

namespace AiRulesSync

/-- Lexical prefix predicate on normalized path segment lists. -/
def isPathPrefix (root target : List String) : Bool :=
  root.isPrefixOf target

/-- Pure model of `assertSafeTargetPath`:
    Accepts a candidate target path iff it has no null bytes, is not an absolute escape,
    its lexically resolved path stays under `root`, AND the realpath of its nearest
    existing parent directory stays under `root`. -/
def validateTargetPath
    (root resolvedTarget realParent : List String)
    (hasNull isAbsEscape : Bool) : Option (List String) :=
  if hasNull then none
  else if isAbsEscape then none
  else if !isPathPrefix root resolvedTarget then none
  else if !isPathPrefix root realParent then none
  else some resolvedTarget

/-- Theorem 1 (Soundness): Any path accepted by `validateTargetPath` stays within `root`
    both lexically and after resolving symlinked parent directories. -/
theorem validateTargetPath_sound
    (root resolvedTarget realParent out : List String)
    (hasNull isAbsEscape : Bool)
    (h : validateTargetPath root resolvedTarget realParent hasNull isAbsEscape = some out) :
    out = resolvedTarget ∧ isPathPrefix root out = true ∧ isPathPrefix root realParent = true := by
  unfold validateTargetPath at h
  cases hasNull
  · cases isAbsEscape
    · cases hLex : isPathPrefix root resolvedTarget
      · simp [hLex] at h
      · cases hReal : isPathPrefix root realParent
        · simp [hLex, hReal] at h
        · simp [hLex, hReal] at h
          subst h
          exact ⟨rfl, hLex, rfl⟩
    · simp at h
  · simp at h

/-- Theorem 2: Null-byte paths are always rejected. -/
theorem validateTargetPath_rejects_null
    (root resolvedTarget realParent : List String) (isAbsEscape : Bool) :
    validateTargetPath root resolvedTarget realParent true isAbsEscape = none := by
  simp [validateTargetPath]

/-- Theorem 3: Absolute escape paths are always rejected. -/
theorem validateTargetPath_rejects_absolute
    (root resolvedTarget realParent : List String) :
    validateTargetPath root resolvedTarget realParent false true = none := by
  simp [validateTargetPath]

/-- Theorem 4: Symlinked parent directories escaping `root` are always rejected. -/
theorem validateTargetPath_rejects_symlink_escape
    (root resolvedTarget realParent : List String) (hasNull isAbsEscape : Bool)
    (hEsc : isPathPrefix root realParent = false) :
    validateTargetPath root resolvedTarget realParent hasNull isAbsEscape = none := by
  unfold validateTargetPath
  cases hasNull <;> cases isAbsEscape <;> cases isPathPrefix root resolvedTarget <;> simp [hEsc]

/-- Slot state for general `dotfile`/`any` target paths. -/
inductive DotfileSlot (Content Src : Type) where
  | empty : DotfileSlot Content Src
  | userFile (content : Content) : DotfileSlot Content Src
  | brokenLink : DotfileSlot Content Src
  | managedLink (src : Src) : DotfileSlot Content Src
  deriving DecidableEq

/-- Full `dotfile`/`any` state including source repository store and temporary import backups. -/
structure DotfileState (Target Content Src : Type) where
  fs : Target → DotfileSlot Content Src
  sourceStore : Src → Option Content
  backupStore : Src → Option Content
  manifest : Target → Option Src

private def upd {α β : Type} [DecidableEq α] (f : α → β) (k : α) (v : β) : α → β :=
  fun x => if x = k then v else f x

/-- Validated `add` begin step: rejected paths leave state untouched; real user files conflict (no-op). -/
def dotfileAddBegin {Target Content Src : Type} [DecidableEq Target]
    (st : DotfileState Target Content Src) (t : Target) (src : Src) (pathValid : Bool) :
    DotfileState Target Content Src :=
  if !pathValid then st
  else
    match st.fs t with
    | .userFile _ => st
    | _           => { st with fs := upd st.fs t (.managedLink src) }

/-- Rollback of `dotfileAddBegin` when manifest write fails. -/
def dotfileAddRollback {Target Content Src : Type} [DecidableEq Target]
    (pre : DotfileState Target Content Src) (t : Target)
    (mid : DotfileState Target Content Src) : DotfileState Target Content Src :=
  { mid with fs := upd mid.fs t (pre.fs t) }

/-- Theorem 5: Invalid/escaping target paths leave the entire state unchanged. -/
theorem dotfileAdd_rejects_invalid_path {Target Content Src : Type} [DecidableEq Target]
    (st : DotfileState Target Content Src) (t : Target) (src : Src) :
    dotfileAddBegin st t src false = st := by
  simp [dotfileAddBegin]

/-- Theorem 6: `dotfileAddBegin` never overwrites a pre-existing unmanaged user file. -/
theorem dotfileAdd_preserves_userFile {Target Content Src : Type} [DecidableEq Target]
    (st : DotfileState Target Content Src) (t target : Target) (src : Src)
    (c : Content) (valid : Bool) (hUser : st.fs t = .userFile c) :
    (dotfileAddBegin st target src valid).fs t = .userFile c := by
  unfold dotfileAddBegin
  cases valid
  · simp [hUser]
  · cases hT : st.fs target with
    | userFile _ => simpa using hUser
    | empty | brokenLink | managedLink _ =>
      by_cases hEq : t = target
      · subst hEq; rw [hUser] at hT; cases hT
      · simp [upd, hEq, hUser]

/-- Theorem 7: `add`-then-rollback restores the EXACT pre-operation state. -/
theorem dotfileAddRollback_exact_restoration {Target Content Src : Type} [DecidableEq Target]
    (st : DotfileState Target Content Src) (t : Target) (src : Src) (valid : Bool) :
    dotfileAddRollback st t (dotfileAddBegin st t src valid) = st := by
  cases st with
  | mk fs sourceStore backupStore manifest =>
    cases valid
    · simp only [dotfileAddBegin, dotfileAddRollback, Bool.not_false, ↓reduceIte]
      congr 1
      funext x
      by_cases hx : x = t <;> simp [upd, hx]
    · cases hfs : fs t <;> simp [dotfileAddBegin, dotfileAddRollback, hfs] <;>
      · funext x
        by_cases hx : x = t
        · subst hx; simp [upd, hfs]
        · simp [upd, hx]

/-- Transactional `import` begin with source backup (models `force: true` backup in `manager.ts`). -/
def importBeginWithBackup {Target Content Src : Type} [DecidableEq Target] [DecidableEq Src]
    (st : DotfileState Target Content Src) (t : Target) (src : Src) (c : Content) :
    DotfileState Target Content Src :=
  { fs := upd st.fs t .empty
    sourceStore := upd st.sourceStore src (some c)
    backupStore := upd st.backupStore src (st.sourceStore src)
    manifest := st.manifest }

/-- Transactional `import` rollback restoring BOTH user file and original source store, clearing backup. -/
def importRollbackWithBackup {Target Content Src : Type} [DecidableEq Target] [DecidableEq Src]
    (t : Target) (src : Src) (c : Content)
    (mid : DotfileState Target Content Src) : DotfileState Target Content Src :=
  { fs := upd mid.fs t (.userFile c)
    sourceStore := upd mid.sourceStore src (mid.backupStore src)
    backupStore := upd mid.backupStore src none
    manifest := mid.manifest }

/-- Theorem 8: Backup-and-rollback on failed `import` restores `fs`, `sourceStore`, `backupStore`,
    and `manifest` identically to the pre-import state with zero leaked backups. -/
theorem importRollbackWithBackup_exact_restoration {Target Content Src : Type}
    [DecidableEq Target] [DecidableEq Src]
    (st : DotfileState Target Content Src) (t : Target) (src : Src) (c : Content)
    (hUser : st.fs t = .userFile c)
    (hNoBackup : st.backupStore src = none) :
    importRollbackWithBackup t src c (importBeginWithBackup st t src c) = st := by
  cases st with
  | mk fs sourceStore backupStore manifest =>
    simp only [importBeginWithBackup, importRollbackWithBackup]
    congr 1
    · funext x
      by_cases hx : x = t
      · subst hx; simpa [upd] using hUser.symm
      · simp [upd, hx]
    · funext s
      by_cases hs : s = src
      · subst hs; simp [upd]
      · simp [upd, hs]
    · funext s
      by_cases hs : s = src
      · subst hs; simpa [upd] using hNoBackup.symm
      · simp [upd, hs]

/-- Idempotent `apply` on `DotfileState`. -/
def dotfileApply {Target Content Src : Type}
    (st : DotfileState Target Content Src) : DotfileState Target Content Src :=
  { st with
    fs := fun t =>
      match st.fs t, st.manifest t with
      | .userFile c, _ => .userFile c
      | _, some src    => .managedLink src
      | other, none    => other }

/-- Theorem 9: Repeated `dotfile`/`any` `apply` is strictly idempotent. -/
theorem dotfileApply_idempotent {Target Content Src : Type}
    (st : DotfileState Target Content Src) :
    dotfileApply (dotfileApply st) = dotfileApply st := by
  cases st with
  | mk fs sourceStore backupStore manifest =>
    simp only [dotfileApply]
    congr 1
    funext t
    cases hfs : fs t <;> cases hm : manifest t <;> simp

/-- Clean `unstow` removing all manifest-tracked symlinks while preserving user files. -/
def dotfileUnstow {Target Content Src : Type}
    (st : DotfileState Target Content Src) : DotfileState Target Content Src :=
  { st with
    fs := fun t =>
      match st.manifest t, st.fs t with
      | some _, .userFile c => .userFile c
      | some _, _           => .empty
      | none,   other       => other
    manifest := fun _ => none }

/-- Consistency predicate: every managed link on disk is backed by a manifest entry. -/
def NoOrphanDotfileLinks {Target Content Src : Type}
    (st : DotfileState Target Content Src) : Prop :=
  ∀ t src, st.fs t = .managedLink src → st.manifest t = some src

/-- Theorem 10: `dotfileUnstow` leaves ZERO managed links when starting from a consistent state. -/
theorem dotfileUnstow_no_managed_links {Target Content Src : Type}
    (st : DotfileState Target Content Src)
    (hClean : NoOrphanDotfileLinks st) :
    ∀ t src, (dotfileUnstow st).fs t ≠ .managedLink src := by
  intro t src hEq
  cases hfs : st.fs t with
  | managedLink src' =>
    have hm := hClean t src' hfs
    simp [dotfileUnstow, hm, hfs] at hEq
  | empty =>
    cases hm : st.manifest t <;> simp [dotfileUnstow, hm, hfs] at hEq
  | brokenLink =>
    cases hm : st.manifest t <;> simp [dotfileUnstow, hm, hfs] at hEq
  | userFile c =>
    cases hm : st.manifest t <;> simp [dotfileUnstow, hm, hfs] at hEq

/-- Theorem 11: `dotfileUnstow` preserves all unmanaged user files. -/
theorem dotfileUnstow_preserves_userFile {Target Content Src : Type}
    (st : DotfileState Target Content Src) (t : Target) (c : Content)
    (hUser : st.fs t = .userFile c) :
    (dotfileUnstow st).fs t = .userFile c := by
  cases hm : st.manifest t <;> simp [dotfileUnstow, hm, hUser]

end AiRulesSync
