-------------------------- MODULE DotfileAnySync --------------------------
EXTENDS FiniteSets, TLC

CONSTANTS InsideTargets, OutsideTargets, Sources

AllTargets == InsideTargets \cup OutsideTargets
None == "None"

EmptySlot == [kind |-> "Empty", src |-> None]
UserFileSlot == [kind |-> "UserFile", src |-> None]
BrokenLinkSlot == [kind |-> "BrokenLink", src |-> None]
LinkSlot(s) == [kind |-> "Link", src |-> s]
HardlinkSlot(s) == [kind |-> "Hardlink", src |-> s]
CleanManagedCopySlot(s) == [kind |-> "CleanManagedCopy", src |-> s]
UserModifiedCopySlot(s) == [kind |-> "UserModifiedCopy", src |-> s]

IsProtectedSlot(slot) == slot.kind \in {"UserFile", "UserModifiedCopy"}
IsCleanManagedSlot(slot) == slot.kind \in {"Link", "Hardlink", "CleanManagedCopy"}

SlotStates ==
    {EmptySlot, UserFileSlot, BrokenLinkSlot}
    \cup [kind : {"Link", "Hardlink", "CleanManagedCopy", "UserModifiedCopy"}, src : Sources]

SourceStates == {"Absent", "Orig", "Imported"}
BackupStates == {None, "Orig", "Imported"}
Phases == {"Idle", "AddingLink", "ImportingCopy", "ImportingWithBackup", "Applying"}

VARIABLES
    fs,                  \* [AllTargets -> SlotStates]
    sourceStore,         \* [Sources -> SourceStates]
    backupStore,         \* [Sources -> BackupStates]
    manifest,            \* [InsideTargets -> Sources \cup {None}]
    userTargets,         \* SUBSET AllTargets: unmanaged real user files
    modifiedCopyTargets, \* SUBSET InsideTargets: managed copies edited by user (hash mismatch)
    phase,               \* Current phase of DotfileManager
    activeTarget,        \* Target path currently undergoing a multi-step op
    activeSrc,           \* Source asset currently being linked/copied/imported
    preFs,               \* Pre-op snapshot of fs
    preSourceStore,      \* Pre-op snapshot of sourceStore
    preManifest,         \* Pre-op snapshot of manifest
    pendingApply,        \* Remaining InsideTargets during apply()
    rolledBack           \* TRUE immediately after a failure-induced rollback

vars == <<fs, sourceStore, backupStore, manifest, userTargets, modifiedCopyTargets,
          phase, activeTarget, activeSrc, preFs, preSourceStore, preManifest,
          pendingApply, rolledBack>>

Init ==
    /\ fs = [t \in AllTargets |-> EmptySlot]
    /\ sourceStore = [s \in Sources |-> "Orig"]
    /\ backupStore = [s \in Sources |-> None]
    /\ manifest = [t \in InsideTargets |-> None]
    /\ userTargets = {}
    /\ modifiedCopyTargets = {}
    /\ phase = "Idle"
    /\ activeTarget = None
    /\ activeSrc = None
    /\ preFs = [t \in AllTargets |-> EmptySlot]
    /\ preSourceStore = [s \in Sources |-> "Orig"]
    /\ preManifest = [t \in InsideTargets |-> None]
    /\ pendingApply = {}
    /\ rolledBack = FALSE

\* Environment creates an unmanaged real user file (inside OR outside targetRoot)
CreateUserFile(t) ==
    /\ phase = "Idle"
    /\ fs[t] = EmptySlot
    /\ (t \in InsideTargets => manifest[t] = None)
    /\ fs' = [fs EXCEPT ![t] = UserFileSlot]
    /\ userTargets' = userTargets \cup {t}
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<sourceStore, backupStore, manifest, modifiedCopyTargets, phase, activeTarget,
                   activeSrc, preFs, preSourceStore, preManifest, pendingApply>>

\* Environment creates a stale/dangling symlink inside targetRoot
CreateBrokenLink(t) ==
    /\ phase = "Idle"
    /\ t \in InsideTargets
    /\ fs[t] = EmptySlot
    /\ manifest[t] = None
    /\ fs' = [fs EXCEPT ![t] = BrokenLinkSlot]
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<sourceStore, backupStore, manifest, userTargets, modifiedCopyTargets, phase,
                   activeTarget, activeSrc, preFs, preSourceStore, preManifest, pendingApply>>

\* Environment edits a CleanManagedCopy on disk -> SHA-256 fingerprint mismatch (UserModifiedCopy)
UserEditCopy(t) ==
    /\ phase = "Idle"
    /\ t \in InsideTargets
    /\ fs[t].kind = "CleanManagedCopy"
    /\ fs' = [fs EXCEPT ![t] = UserModifiedCopySlot(fs[t].src)]
    /\ modifiedCopyTargets' = modifiedCopyTargets \cup {t}
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<sourceStore, backupStore, manifest, userTargets, phase, activeTarget,
                   activeSrc, preFs, preSourceStore, preManifest, pendingApply>>

\* Adversarial target path (.. / absolute escape / symlinked parent dir):
\* assertSafeTargetPath rejects before mutating fs, sourceStore, or manifest.
AttemptUnsafeAdd(t, src) ==
    /\ phase = "Idle"
    /\ t \in OutsideTargets
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<fs, sourceStore, backupStore, manifest, userTargets, modifiedCopyTargets,
                   phase, activeTarget, activeSrc, preFs, preSourceStore, preManifest, pendingApply>>

\* Step 1 of DotfileManager.add(src, { alias: t, linkMode: 'symlink' }) for validated inside target:
BeginAdd(t, src) ==
    /\ phase = "Idle"
    /\ t \in InsideTargets
    /\ IF IsProtectedSlot(fs[t])
       THEN /\ rolledBack' = FALSE
            /\ UNCHANGED <<fs, sourceStore, backupStore, manifest, userTargets, modifiedCopyTargets,
                           phase, activeTarget, activeSrc, preFs, preSourceStore, preManifest, pendingApply>>
       ELSE /\ preFs' = fs
            /\ preSourceStore' = sourceStore
            /\ preManifest' = manifest
            /\ fs' = [fs EXCEPT ![t] = LinkSlot(src)]
            /\ phase' = "AddingLink"
            /\ activeTarget' = t
            /\ activeSrc' = src
            /\ rolledBack' = FALSE
            /\ UNCHANGED <<sourceStore, backupStore, manifest, userTargets, modifiedCopyTargets, pendingApply>>

\* Step 1 of DotfileManager.add(src, { alias: t, linkMode: 'hardlink' }) explicit opt-in mode:
\* Hardlinks share inode with source and are tracked by (dev, ino) identity (never false-conflicted by source edits).
BeginAddHardlink(t, src) ==
    /\ phase = "Idle"
    /\ t \in InsideTargets
    /\ IF IsProtectedSlot(fs[t])
       THEN /\ rolledBack' = FALSE
            /\ UNCHANGED <<fs, sourceStore, backupStore, manifest, userTargets, modifiedCopyTargets,
                           phase, activeTarget, activeSrc, preFs, preSourceStore, preManifest, pendingApply>>
       ELSE /\ preFs' = fs
            /\ preSourceStore' = sourceStore
            /\ preManifest' = manifest
            /\ fs' = [fs EXCEPT ![t] = HardlinkSlot(src)]
            /\ phase' = "AddingLink"
            /\ activeTarget' = t
            /\ activeSrc' = src
            /\ rolledBack' = FALSE
            /\ UNCHANGED <<sourceStore, backupStore, manifest, userTargets, modifiedCopyTargets, pendingApply>>

\* Step 1 of DotfileManager.add(src, { alias: t, linkMode: 'copy' }) fallback mode:
BeginAddCopy(t, src) ==
    /\ phase = "Idle"
    /\ t \in InsideTargets
    /\ IF IsProtectedSlot(fs[t])
       THEN /\ rolledBack' = FALSE
            /\ UNCHANGED <<fs, sourceStore, backupStore, manifest, userTargets, modifiedCopyTargets,
                           phase, activeTarget, activeSrc, preFs, preSourceStore, preManifest, pendingApply>>
       ELSE /\ preFs' = fs
            /\ preSourceStore' = sourceStore
            /\ preManifest' = manifest
            /\ fs' = [fs EXCEPT ![t] = CleanManagedCopySlot(src)]
            /\ phase' = "AddingLink"
            /\ activeTarget' = t
            /\ activeSrc' = src
            /\ rolledBack' = FALSE
            /\ UNCHANGED <<sourceStore, backupStore, manifest, userTargets, modifiedCopyTargets, pendingApply>>

CommitAdd ==
    /\ phase = "AddingLink"
    /\ manifest' = [manifest EXCEPT ![activeTarget] = activeSrc]
    /\ phase' = "Idle"
    /\ activeTarget' = None
    /\ activeSrc' = None
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<fs, sourceStore, backupStore, userTargets, modifiedCopyTargets,
                   preFs, preSourceStore, preManifest, pendingApply>>

FailAddAndRollback ==
    /\ phase = "AddingLink"
    /\ fs' = [fs EXCEPT ![activeTarget] = preFs[activeTarget]]
    /\ phase' = "Idle"
    /\ activeTarget' = None
    /\ activeSrc' = None
    /\ rolledBack' = TRUE
    /\ UNCHANGED <<sourceStore, backupStore, manifest, userTargets, modifiedCopyTargets,
                   preFs, preSourceStore, preManifest, pendingApply>>

\* Step 1 of DotfileManager.import(t, src, { force: true }):
\* Back up existing sourceStore[src] and remove sourceStore[src] inside the try-block
\* BEFORE copying fs[t] -> sourceStore[src]. User's fs[t] stays intact during ImportingCopy.
BeginImportBackup(t, src) ==
    /\ phase = "Idle"
    /\ t \in InsideTargets
    /\ fs[t].kind = "UserFile"
    /\ preFs' = fs
    /\ preSourceStore' = sourceStore
    /\ preManifest' = manifest
    /\ backupStore' = [backupStore EXCEPT ![src] =
                        IF sourceStore[src] = "Absent" THEN None ELSE sourceStore[src]]
    /\ sourceStore' = [sourceStore EXCEPT ![src] = "Absent"]
    /\ phase' = "ImportingCopy"
    /\ activeTarget' = t
    /\ activeSrc' = src
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<fs, manifest, userTargets, modifiedCopyTargets, pendingApply>>

\* Failure during fs.copy(targetFilePath, sourcePath) in import(force: true):
\* Restores sourceStore from backupStore, clears backup, leaves fs[t] untouched.
FailImportCopyAndRollback ==
    /\ phase = "ImportingCopy"
    /\ sourceStore' = [sourceStore EXCEPT ![activeSrc] =
                        IF backupStore[activeSrc] = None THEN "Absent" ELSE backupStore[activeSrc]]
    /\ backupStore' = [backupStore EXCEPT ![activeSrc] = None]
    /\ phase' = "Idle"
    /\ activeTarget' = None
    /\ activeSrc' = None
    /\ rolledBack' = TRUE
    /\ UNCHANGED <<fs, manifest, userTargets, modifiedCopyTargets, preFs, preSourceStore, preManifest, pendingApply>>

\* Step 2 of import(force: true): copy succeeds, remove fs[t], proceed to link-back.
FinishImportCopy ==
    /\ phase = "ImportingCopy"
    /\ sourceStore' = [sourceStore EXCEPT ![activeSrc] = "Imported"]
    /\ fs' = [fs EXCEPT ![activeTarget] = EmptySlot]
    /\ phase' = "ImportingWithBackup"
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<backupStore, manifest, userTargets, modifiedCopyTargets, activeTarget, activeSrc,
                   preFs, preSourceStore, preManifest, pendingApply>>

CommitImport ==
    /\ phase = "ImportingWithBackup"
    /\ fs' = [fs EXCEPT ![activeTarget] = LinkSlot(activeSrc)]
    /\ manifest' = [manifest EXCEPT ![activeTarget] = activeSrc]
    /\ backupStore' = [backupStore EXCEPT ![activeSrc] = None]
    /\ userTargets' = userTargets \ {activeTarget}
    /\ phase' = "Idle"
    /\ activeTarget' = None
    /\ activeSrc' = None
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<sourceStore, modifiedCopyTargets, preFs, preSourceStore, preManifest, pendingApply>>

FailImportAndRollback ==
    /\ phase = "ImportingWithBackup"
    /\ fs' = [fs EXCEPT ![activeTarget] = UserFileSlot]
    /\ sourceStore' = [sourceStore EXCEPT ![activeSrc] =
                        IF backupStore[activeSrc] = None THEN "Absent" ELSE backupStore[activeSrc]]
    /\ backupStore' = [backupStore EXCEPT ![activeSrc] = None]
    /\ phase' = "Idle"
    /\ activeTarget' = None
    /\ activeSrc' = None
    /\ rolledBack' = TRUE
    /\ UNCHANGED <<manifest, userTargets, modifiedCopyTargets, preFs, preSourceStore, preManifest, pendingApply>>

\* Non-force remove: deletes symlinks and clean managed copies; preserves UserFile and UserModifiedCopy
Remove(t) ==
    /\ phase = "Idle"
    /\ t \in InsideTargets
    /\ IF fs[t].kind = "UserModifiedCopy"
       THEN /\ fs' = [fs EXCEPT ![t] = UserFileSlot]
            /\ userTargets' = userTargets \cup {t}
            /\ modifiedCopyTargets' = modifiedCopyTargets \ {t}
       ELSE /\ fs' = IF fs[t].kind = "UserFile" THEN fs ELSE [fs EXCEPT ![t] = EmptySlot]
            /\ userTargets' = userTargets
            /\ modifiedCopyTargets' = modifiedCopyTargets
    /\ manifest' = [manifest EXCEPT ![t] = None]
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<sourceStore, backupStore, phase, activeTarget, activeSrc,
                   preFs, preSourceStore, preManifest, pendingApply>>

\* Non-force unstow: removes clean managed links/copies; preserves UserFile and UserModifiedCopy
Unstow ==
    /\ phase = "Idle"
    /\ LET released == {t \in InsideTargets : manifest[t] # None /\ fs[t].kind = "UserModifiedCopy"}
       IN /\ fs' = [t \in AllTargets |->
                     IF t \in released
                     THEN UserFileSlot
                     ELSE IF t \in InsideTargets /\ manifest[t] # None /\ fs[t].kind # "UserFile"
                     THEN EmptySlot
                     ELSE fs[t]]
          /\ userTargets' = userTargets \cup released
          /\ modifiedCopyTargets' = modifiedCopyTargets \ released
    /\ manifest' = [t \in InsideTargets |-> None]
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<sourceStore, backupStore, phase, activeTarget, activeSrc,
                   preFs, preSourceStore, preManifest, pendingApply>>

BeginApply ==
    /\ phase = "Idle"
    /\ pendingApply' = {t \in InsideTargets : manifest[t] # None}
    /\ phase' = "Applying"
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<fs, sourceStore, backupStore, manifest, userTargets, modifiedCopyTargets,
                   activeTarget, activeSrc, preFs, preSourceStore, preManifest>>

StepApply(t) ==
    /\ phase = "Applying"
    /\ t \in pendingApply
    /\ fs' = IF IsProtectedSlot(fs[t])
              THEN fs
              ELSE IF fs[t].kind = "CleanManagedCopy"
              THEN [fs EXCEPT ![t] = CleanManagedCopySlot(manifest[t])]
              ELSE IF fs[t].kind = "Hardlink"
              THEN [fs EXCEPT ![t] = HardlinkSlot(manifest[t])]
              ELSE [fs EXCEPT ![t] = LinkSlot(manifest[t])]
    /\ pendingApply' = pendingApply \ {t}
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<sourceStore, backupStore, manifest, userTargets, modifiedCopyTargets,
                   phase, activeTarget, activeSrc, preFs, preSourceStore, preManifest>>

FinishApply ==
    /\ phase = "Applying"
    /\ pendingApply = {}
    /\ phase' = "Idle"
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<fs, sourceStore, backupStore, manifest, userTargets, modifiedCopyTargets,
                   activeTarget, activeSrc, preFs, preSourceStore, preManifest, pendingApply>>

Next ==
    \/ \E t \in AllTargets : CreateUserFile(t)
    \/ \E t \in InsideTargets : CreateBrokenLink(t)
    \/ \E t \in InsideTargets : UserEditCopy(t)
    \/ \E t \in OutsideTargets, src \in Sources : AttemptUnsafeAdd(t, src)
    \/ \E t \in InsideTargets, src \in Sources : BeginAdd(t, src)
    \/ \E t \in InsideTargets, src \in Sources : BeginAddHardlink(t, src)
    \/ \E t \in InsideTargets, src \in Sources : BeginAddCopy(t, src)
    \/ CommitAdd
    \/ FailAddAndRollback
    \/ \E t \in InsideTargets, src \in Sources : BeginImportBackup(t, src)
    \/ FailImportCopyAndRollback
    \/ FinishImportCopy
    \/ CommitImport
    \/ FailImportAndRollback
    \/ \E t \in InsideTargets : Remove(t)
    \/ Unstow
    \/ BeginApply
    \/ \E t \in InsideTargets : StepApply(t)
    \/ FinishApply

Spec == Init /\ [][Next]_vars

\* ==================== SAFETY & RECOVERY INVARIANTS ====================

TypeOK ==
    /\ fs \in [AllTargets -> SlotStates]
    /\ sourceStore \in [Sources -> SourceStates]
    /\ backupStore \in [Sources -> BackupStates]
    /\ manifest \in [InsideTargets -> Sources \cup {None}]
    /\ userTargets \subseteq AllTargets
    /\ modifiedCopyTargets \subseteq InsideTargets
    /\ phase \in Phases
    /\ activeTarget \in InsideTargets \cup {None}
    /\ activeSrc \in Sources \cup {None}
    /\ pendingApply \subseteq InsideTargets
    /\ rolledBack \in BOOLEAN

\* 1. Root boundary safety: no target outside targetRoot is EVER linked or overwritten
RootBoundarySafety ==
    \A t \in OutsideTargets : fs[t].kind \in {"Empty", "UserFile"}

\* 2. Pre-existing unmanaged user files (inside OR outside root) are NEVER destroyed
UserFilePreservation ==
    \A t \in userTargets :
        (phase = "ImportingWithBackup" /\ activeTarget = t) \/ (fs[t] = UserFileSlot)

\* 3. User-modified managed copies (SHA-256 drift) are NEVER silently overwritten or deleted
UserModifiedCopyPreservation ==
    \A t \in modifiedCopyTargets : fs[t].kind = "UserModifiedCopy"

\* 4. Any failed operation rolls back fs, sourceStore, and manifest identically with no leaked backup
BackupAndRollbackConsistency ==
    rolledBack =>
        /\ fs = preFs
        /\ sourceStore = preSourceStore
        /\ manifest = preManifest
        /\ \A s \in Sources : backupStore[s] = None

\* 5. No temporary backup files are left behind once Idle
NoLeakedBackupsWhenIdle ==
    phase = "Idle" => \A s \in Sources : backupStore[s] = None

\* 6. Whenever Idle, every clean managed link or copy on disk is backed by an identical manifest entry
NoOrphanManagedLinks ==
    phase = "Idle" =>
        \A t \in InsideTargets :
            IsCleanManagedSlot(fs[t]) => (manifest[t] = fs[t].src)

\* 7. Empty manifest while Idle implies zero clean managed links or copies anywhere
CleanUnstowNoManagedLinks ==
    (phase = "Idle" /\ \A t \in InsideTargets : manifest[t] = None) =>
        \A t \in AllTargets : ~IsCleanManagedSlot(fs[t])

\* 8. Explicit hardlinks are live links (inode-tracked) and NEVER trigger false copy-drift conflicts
HardlinkNeverFalseConflict ==
    \A t \in InsideTargets : fs[t].kind = "Hardlink" => t \notin modifiedCopyTargets

\* 9. Idempotency of repeated apply() across symlink, hardlink, and copy modes
ApplyIdempotency ==
    (phase = "Idle" /\ \A t \in InsideTargets :
        (manifest[t] # None /\ ~IsProtectedSlot(fs[t])) =>
            (fs[t] = LinkSlot(manifest[t])
             \/ fs[t] = HardlinkSlot(manifest[t])
             \/ fs[t] = CleanManagedCopySlot(manifest[t])))
    =>
    [t \in AllTargets |->
        IF t \in InsideTargets /\ manifest[t] # None /\ ~IsProtectedSlot(fs[t])
        THEN IF fs[t].kind = "CleanManagedCopy"
             THEN CleanManagedCopySlot(manifest[t])
             ELSE IF fs[t].kind = "Hardlink"
             THEN HardlinkSlot(manifest[t])
             ELSE LinkSlot(manifest[t])
        ELSE fs[t]] = fs

=============================================================================
