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


/-!
## Copy-Mode Cross-Platform Fallback & Managed Content-Hash Verification
Models `copy` / `hardlink` fallback materialization in `src/dotany/link-strategy.ts` and
`src/dotany/manager.ts`: every managed copy records its canonical SHA-256 content hash;
a local user edit changes `actualHash` so `recordedHash ≠ actualHash`, turning the slot into
a protected user-modified conflict that is NEVER silently overwritten or deleted.
-/

/-- Slot state for copy/hardlink fallback mode with SHA-256 fingerprint tracking. -/
inductive CopySlot (Content Hash Src : Type) where
  | empty : CopySlot Content Hash Src
  | userFile (content : Content) : CopySlot Content Hash Src
  | managedCopy (src : Src) (content : Content) (recordedHash : Hash) (actualHash : Hash) :
      CopySlot Content Hash Src
  deriving DecidableEq

/-- State for copy-mode managed targets and their sidecar fingerprint store. -/
structure CopyState (Target Content Hash Src : Type) where
  fs : Target → CopySlot Content Hash Src
  stateStore : Target → Option (Src × Hash)
  manifest : Target → Option Src

/-- Copy-mode `add` begin step: refuses to overwrite unmanaged user files OR user-modified
    managed copies (`recordedHash ≠ actualHash`). -/
def copyAddBegin {Target Content Hash Src : Type} [DecidableEq Target] [DecidableEq Hash]
    (st : CopyState Target Content Hash Src) (t : Target) (src : Src) (c : Content) (h : Hash) :
    CopyState Target Content Hash Src :=
  match st.fs t with
  | .userFile _ => st
  | .managedCopy _ _ rh ah =>
      if rh ≠ ah then st
      else
        { st with
          fs := upd st.fs t (.managedCopy src c h h)
          stateStore := upd st.stateStore t (some (src, h)) }
  | .empty =>
      { st with
        fs := upd st.fs t (.managedCopy src c h h)
        stateStore := upd st.stateStore t (some (src, h)) }

/-- Exact rollback of `copyAddBegin` when manifest write or copy materialization fails. -/
def copyAddRollback {Target Content Hash Src : Type} [DecidableEq Target]
    (pre : CopyState Target Content Hash Src) (t : Target)
    (mid : CopyState Target Content Hash Src) : CopyState Target Content Hash Src :=
  { mid with
    fs := upd mid.fs t (pre.fs t)
    stateStore := upd mid.stateStore t (pre.stateStore t) }

/-- Non-force copy-mode `unlink`: removes ONLY clean managed copies (`recordedHash = actualHash`);
    preserves unmanaged user files and user-modified copies (`recordedHash ≠ actualHash`). -/
def copyUnlink {Target Content Hash Src : Type} [DecidableEq Target] [DecidableEq Hash]
    (st : CopyState Target Content Hash Src) (t : Target) :
    CopyState Target Content Hash Src :=
  match st.fs t with
  | .managedCopy _ _ rh ah =>
      if rh = ah then
        { st with
          fs := upd st.fs t .empty
          stateStore := upd st.stateStore t none }
      else
        { st with stateStore := upd st.stateStore t none }
  | _ => st

/-- Idempotent copy-mode `apply`: updates clean managed copies / empty slots while preserving
    both unmanaged user files and user-modified managed copies. -/
def copyApply {Target Content Hash Src : Type} [DecidableEq Hash]
    (srcContent : Src → Content) (srcHash : Src → Hash)
    (st : CopyState Target Content Hash Src) : CopyState Target Content Hash Src :=
  { st with
    fs := fun t =>
      match st.fs t, st.manifest t with
      | .userFile c, _ => .userFile c
      | .managedCopy s c rh ah, _ =>
          if rh ≠ ah then .managedCopy s c rh ah
          else
            match st.manifest t with
            | some msrc => .managedCopy msrc (srcContent msrc) (srcHash msrc) (srcHash msrc)
            | none      => .managedCopy s c rh ah
      | .empty, some msrc => .managedCopy msrc (srcContent msrc) (srcHash msrc) (srcHash msrc)
      | .empty, none      => .empty }

/-- Theorem 12: `copyAddBegin` NEVER overwrites a user-modified managed copy (`rh ≠ ah`). -/
theorem copyAdd_preserves_userModifiedCopy {Target Content Hash Src : Type}
    [DecidableEq Target] [DecidableEq Hash]
    (st : CopyState Target Content Hash Src) (t target : Target)
    (s src : Src) (c cNew : Content) (rh ah hNew : Hash)
    (hMod : st.fs t = .managedCopy s c rh ah) (hDrift : rh ≠ ah) :
    (copyAddBegin st target src cNew hNew).fs t = .managedCopy s c rh ah := by
  unfold copyAddBegin
  by_cases hEq : t = target
  · subst hEq
    simp [hMod, hDrift]
  · cases hT : st.fs target with
    | userFile _ => simpa using hMod
    | empty => simp [upd, hEq, hMod]
    | managedCopy s' c' rh' ah' =>
      by_cases hD : rh' ≠ ah'
      · simp [hD, hMod]
      · simp [hD, upd, hEq, hMod]

/-- Theorem 13: Non-force `copyUnlink` NEVER deletes a user-modified managed copy (`rh ≠ ah`)
    and preserves its exact user content. -/
theorem copyUnlink_preserves_userModifiedCopy {Target Content Hash Src : Type}
    [DecidableEq Target] [DecidableEq Hash]
    (st : CopyState Target Content Hash Src) (t : Target)
    (s : Src) (c : Content) (rh ah : Hash)
    (hMod : st.fs t = .managedCopy s c rh ah) (hDrift : rh ≠ ah) :
    (copyUnlink st t).fs t = .managedCopy s c rh ah := by
  unfold copyUnlink
  simp [hMod, hDrift]

/-- Theorem 14: `copyUnlink` cleanly removes an unmodified managed copy (`rh = ah`)
    and clears its fingerprint state entry. -/
theorem copyUnlink_removes_cleanManagedCopy {Target Content Hash Src : Type}
    [DecidableEq Target] [DecidableEq Hash]
    (st : CopyState Target Content Hash Src) (t : Target)
    (s : Src) (c : Content) (h : Hash)
    (hClean : st.fs t = .managedCopy s c h h) :
    (copyUnlink st t).fs t = .empty ∧ (copyUnlink st t).stateStore t = none := by
  unfold copyUnlink
  simp [hClean, upd]

/-- Theorem 15: Copy-mode `add`-then-rollback restores the EXACT pre-operation filesystem
    and fingerprint state store (for empty, userFile, clean copy, or modified copy). -/
theorem copyAddRollback_exact_restoration {Target Content Hash Src : Type}
    [DecidableEq Target] [DecidableEq Hash]
    (st : CopyState Target Content Hash Src) (t : Target) (src : Src) (c : Content) (h : Hash) :
    copyAddRollback st t (copyAddBegin st t src c h) = st := by
  cases st with
  | mk fs stateStore manifest =>
    cases hfs : fs t with
    | empty =>
      simp only [copyAddBegin, copyAddRollback, hfs]
      congr 1
      · funext x
        by_cases hx : x = t
        · subst hx; simp [upd, hfs]
        · simp [upd, hx]
      · funext x
        by_cases hx : x = t <;> simp [upd, hx]
    | userFile uc =>
      simp only [copyAddBegin, copyAddRollback, hfs]
      congr 1
      · funext x
        by_cases hx : x = t
        · subst hx; simp [upd, hfs]
        · simp [upd, hx]
      · funext x
        by_cases hx : x = t <;> simp [upd, hx]
    | managedCopy s' c' rh' ah' =>
      by_cases hD : rh' = ah'
      · simp [copyAddBegin, copyAddRollback, hfs, hD]
        constructor
        · funext x
          by_cases hx : x = t
          · subst hx; simp [upd, hfs, hD]
          · simp [upd, hx]
        · funext x
          by_cases hx : x = t <;> simp [upd, hx]
      · simp [copyAddBegin, copyAddRollback, hfs, hD]
        constructor
        · funext x
          by_cases hx : x = t
          · subst hx; simp [upd, hfs]
          · simp [upd, hx]
        · funext x
          by_cases hx : x = t <;> simp [upd, hx]

/-- Theorem 16: Copy-mode `copyApply` is strictly idempotent while preserving user-modified copies. -/
theorem copyApply_idempotent {Target Content Hash Src : Type} [DecidableEq Hash]
    (srcContent : Src → Content) (srcHash : Src → Hash)
    (st : CopyState Target Content Hash Src) :
    copyApply srcContent srcHash (copyApply srcContent srcHash st) =
      copyApply srcContent srcHash st := by
  cases st with
  | mk fs stateStore manifest =>
    simp only [copyApply]
    congr 1
    funext t
    cases hfs : fs t with
    | empty =>
      cases hm : manifest t <;> simp
    | userFile c =>
      simp
    | managedCopy s c rh ah =>
      by_cases hD : rh ≠ ah
      · simp [hD]
      · cases hm : manifest t <;> simp [hD]


/-! ### 5. Explicit Hardlink Inode-Identity Semantics & Import Copy-Failure Rollback -/

/-- Classification of a target tracked as an explicit hardlink by inode identity `(dev, ino)`. -/
inductive HardlinkClass where
  | liveHardlink
  | unmanaged
  deriving DecidableEq, Repr

/-- Explicit hardlink classification checks inode equality `(targetDev, targetIno) = (srcDev, srcIno)`,
    never comparing a snapshot content hash. -/
def classifyHardlink {Dev Ino : Type} [DecidableEq Dev] [DecidableEq Ino]
    (targetInode srcInode : Dev × Ino) : HardlinkClass :=
  if targetInode = srcInode then .liveHardlink else .unmanaged

/-- In-place upstream source edit updates the file content stored at an inode without changing
    the inode identity `(dev, ino)`. -/
structure InodeFile (Dev Ino Content : Type) where
  inode   : Dev × Ino
  content : Content

def updateInPlace {Dev Ino Content : Type}
    (f : InodeFile Dev Ino Content) (newContent : Content) : InodeFile Dev Ino Content :=
  { f with content := newContent }

/-- Theorem 17: An in-place upstream source content update NEVER causes a false conflict
    for an explicit hardlink because inode identity is invariant under content updates. -/
theorem hardlink_live_no_false_conflict_on_source_update
    {Dev Ino Content : Type} [DecidableEq Dev] [DecidableEq Ino]
    (src : InodeFile Dev Ino Content) (newContent : Content) :
    classifyHardlink src.inode (updateInPlace src newContent).inode = .liveHardlink := by
  simp [classifyHardlink, updateInPlace]

/-- State for explicit hardlink unlink: target slot and source file content. -/
structure HardlinkState (Target Content : Type) where
  targetLinked : Target → Bool
  sourceContent : Content

def hardlinkUnlink {Target Content : Type} [DecidableEq Target]
    (st : HardlinkState Target Content) (t : Target) : HardlinkState Target Content :=
  { st with targetLinked := upd st.targetLinked t false }

/-- Theorem 18: Unlinking an explicit hardlink removes the target entry while leaving
    the underlying source repository content completely intact. -/
theorem hardlink_unlink_preserves_source
    {Target Content : Type} [DecidableEq Target]
    (st : HardlinkState Target Content) (t : Target) :
    (hardlinkUnlink st t).targetLinked t = false ∧
    (hardlinkUnlink st t).sourceContent = st.sourceContent := by
  simp [hardlinkUnlink, upd]

/-- State for `import(..., { force: true })` covering the copy-failure window
    after backing up and removing an existing source entry. -/
structure ImportCopyWindow (Content : Type) where
  targetFile  : Content
  sourceEntry : Option Content
  backupEntry : Option Content

def importBeginBackupAndRemove {Content : Type}
    (st : ImportCopyWindow Content) : ImportCopyWindow Content :=
  { st with sourceEntry := none, backupEntry := st.sourceEntry }

def importRollbackAfterCopyFailure {Content : Type}
    (mid : ImportCopyWindow Content) : ImportCopyWindow Content :=
  { mid with sourceEntry := mid.backupEntry, backupEntry := none }

/-- Theorem 19: If `fs.copy(targetFilePath, sourcePath)` fails during `import(force: true)`
    after the existing `sourcePath` was backed up and removed, rollback restores BOTH
    `sourceEntry` and `targetFile` identically with zero leaked backup. -/
theorem importCopyFailure_exact_rollback {Content : Type}
    (st : ImportCopyWindow Content) (hNoBackup : st.backupEntry = none) :
    importRollbackAfterCopyFailure (importBeginBackupAndRemove st) = st := by
  cases st with
  | mk targetFile sourceEntry backupEntry =>
    simp only at hNoBackup
    subst hNoBackup
    simp [importBeginBackupAndRemove, importRollbackAfterCopyFailure]

end AiRulesSync
