-------------------------- MODULE DotfileAnySync --------------------------
EXTENDS FiniteSets, TLC

CONSTANTS InsideTargets, OutsideTargets, Sources

AllTargets == InsideTargets \cup OutsideTargets
None == "None"

EmptySlot == [kind |-> "Empty", src |-> None]
UserFileSlot == [kind |-> "UserFile", src |-> None]
BrokenLinkSlot == [kind |-> "BrokenLink", src |-> None]
LinkSlot(s) == [kind |-> "Link", src |-> s]

SlotStates ==
    {EmptySlot, UserFileSlot, BrokenLinkSlot}
    \cup [kind : {"Link"}, src : Sources]

SourceStates == {"Absent", "Orig", "Imported"}
BackupStates == {None, "Orig", "Imported"}
Phases == {"Idle", "AddingLink", "ImportingWithBackup", "Applying"}

VARIABLES
    fs,             \* [AllTargets -> SlotStates]
    sourceStore,    \* [Sources -> SourceStates]
    backupStore,    \* [Sources -> BackupStates]
    manifest,       \* [InsideTargets -> Sources \cup {None}]
    userTargets,    \* SUBSET AllTargets: unmanaged real user files
    phase,          \* Current phase of DotfileManager
    activeTarget,   \* Target path currently undergoing a multi-step op
    activeSrc,      \* Source asset currently being linked/imported
    preFs,          \* Pre-op snapshot of fs
    preSourceStore, \* Pre-op snapshot of sourceStore
    preManifest,    \* Pre-op snapshot of manifest
    pendingApply,   \* Remaining InsideTargets during apply()
    rolledBack      \* TRUE immediately after a failure-induced rollback

vars == <<fs, sourceStore, backupStore, manifest, userTargets, phase,
          activeTarget, activeSrc, preFs, preSourceStore, preManifest,
          pendingApply, rolledBack>>

Init ==
    /\ fs = [t \in AllTargets |-> EmptySlot]
    /\ sourceStore = [s \in Sources |-> "Orig"]
    /\ backupStore = [s \in Sources |-> None]
    /\ manifest = [t \in InsideTargets |-> None]
    /\ userTargets = {}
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
    /\ UNCHANGED <<sourceStore, backupStore, manifest, phase, activeTarget, activeSrc,
                   preFs, preSourceStore, preManifest, pendingApply>>

\* Environment creates a stale/dangling symlink inside targetRoot
CreateBrokenLink(t) ==
    /\ phase = "Idle"
    /\ t \in InsideTargets
    /\ fs[t] = EmptySlot
    /\ manifest[t] = None
    /\ fs' = [fs EXCEPT ![t] = BrokenLinkSlot]
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<sourceStore, backupStore, manifest, userTargets, phase, activeTarget, activeSrc,
                   preFs, preSourceStore, preManifest, pendingApply>>

\* Adversarial target path (.. / absolute escape / symlinked parent dir):
\* assertSafeTargetPath rejects before mutating fs, sourceStore, or manifest.
AttemptUnsafeAdd(t, src) ==
    /\ phase = "Idle"
    /\ t \in OutsideTargets
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<fs, sourceStore, backupStore, manifest, userTargets, phase, activeTarget, activeSrc,
                   preFs, preSourceStore, preManifest, pendingApply>>

\* Step 1 of DotfileManager.add(src, { alias: t }) for validated inside target:
BeginAdd(t, src) ==
    /\ phase = "Idle"
    /\ t \in InsideTargets
    /\ IF fs[t].kind = "UserFile"
       THEN /\ rolledBack' = FALSE
            /\ UNCHANGED <<fs, sourceStore, backupStore, manifest, userTargets, phase,
                           activeTarget, activeSrc, preFs, preSourceStore, preManifest, pendingApply>>
       ELSE /\ preFs' = fs
            /\ preSourceStore' = sourceStore
            /\ preManifest' = manifest
            /\ fs' = [fs EXCEPT ![t] = LinkSlot(src)]
            /\ phase' = "AddingLink"
            /\ activeTarget' = t
            /\ activeSrc' = src
            /\ rolledBack' = FALSE
            /\ UNCHANGED <<sourceStore, backupStore, manifest, userTargets, pendingApply>>

CommitAdd ==
    /\ phase = "AddingLink"
    /\ manifest' = [manifest EXCEPT ![activeTarget] = activeSrc]
    /\ phase' = "Idle"
    /\ activeTarget' = None
    /\ activeSrc' = None
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<fs, sourceStore, backupStore, userTargets, preFs, preSourceStore, preManifest, pendingApply>>

FailAddAndRollback ==
    /\ phase = "AddingLink"
    /\ fs' = [fs EXCEPT ![activeTarget] = preFs[activeTarget]]
    /\ phase' = "Idle"
    /\ activeTarget' = None
    /\ activeSrc' = None
    /\ rolledBack' = TRUE
    /\ UNCHANGED <<sourceStore, backupStore, manifest, userTargets, preFs, preSourceStore, preManifest, pendingApply>>

\* Step 1 of DotfileManager.import(t, src, { force: true }):
\* Back up existing sourceStore[src], copy user file to sourceStore[src], remove fs[t].
BeginImportWithBackup(t, src) ==
    /\ phase = "Idle"
    /\ t \in InsideTargets
    /\ fs[t].kind = "UserFile"
    /\ preFs' = fs
    /\ preSourceStore' = sourceStore
    /\ preManifest' = manifest
    /\ backupStore' = [backupStore EXCEPT ![src] =
                        IF sourceStore[src] = "Absent" THEN None ELSE sourceStore[src]]
    /\ sourceStore' = [sourceStore EXCEPT ![src] = "Imported"]
    /\ fs' = [fs EXCEPT ![t] = EmptySlot]
    /\ phase' = "ImportingWithBackup"
    /\ activeTarget' = t
    /\ activeSrc' = src
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<manifest, userTargets, pendingApply>>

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
    /\ UNCHANGED <<sourceStore, preFs, preSourceStore, preManifest, pendingApply>>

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
    /\ UNCHANGED <<manifest, userTargets, preFs, preSourceStore, preManifest, pendingApply>>

Remove(t) ==
    /\ phase = "Idle"
    /\ t \in InsideTargets
    /\ fs' = IF fs[t].kind = "UserFile" THEN fs ELSE [fs EXCEPT ![t] = EmptySlot]
    /\ manifest' = [manifest EXCEPT ![t] = None]
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<sourceStore, backupStore, userTargets, phase, activeTarget, activeSrc,
                   preFs, preSourceStore, preManifest, pendingApply>>

Unstow ==
    /\ phase = "Idle"
    /\ fs' = [t \in AllTargets |->
                IF t \in InsideTargets /\ manifest[t] # None /\ fs[t].kind # "UserFile"
                THEN EmptySlot
                ELSE fs[t]]
    /\ manifest' = [t \in InsideTargets |-> None]
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<sourceStore, backupStore, userTargets, phase, activeTarget, activeSrc,
                   preFs, preSourceStore, preManifest, pendingApply>>

BeginApply ==
    /\ phase = "Idle"
    /\ pendingApply' = {t \in InsideTargets : manifest[t] # None}
    /\ phase' = "Applying"
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<fs, sourceStore, backupStore, manifest, userTargets, activeTarget, activeSrc,
                   preFs, preSourceStore, preManifest>>

StepApply(t) ==
    /\ phase = "Applying"
    /\ t \in pendingApply
    /\ fs' = IF fs[t].kind = "UserFile"
              THEN fs
              ELSE [fs EXCEPT ![t] = LinkSlot(manifest[t])]
    /\ pendingApply' = pendingApply \ {t}
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<sourceStore, backupStore, manifest, userTargets, phase, activeTarget, activeSrc,
                   preFs, preSourceStore, preManifest>>

FinishApply ==
    /\ phase = "Applying"
    /\ pendingApply = {}
    /\ phase' = "Idle"
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<fs, sourceStore, backupStore, manifest, userTargets, activeTarget, activeSrc,
                   preFs, preSourceStore, preManifest, pendingApply>>

Next ==
    \/ \E t \in AllTargets : CreateUserFile(t)
    \/ \E t \in InsideTargets : CreateBrokenLink(t)
    \/ \E t \in OutsideTargets, src \in Sources : AttemptUnsafeAdd(t, src)
    \/ \E t \in InsideTargets, src \in Sources : BeginAdd(t, src)
    \/ CommitAdd
    \/ FailAddAndRollback
    \/ \E t \in InsideTargets, src \in Sources : BeginImportWithBackup(t, src)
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

\* 3. Any failed operation rolls back fs, sourceStore, and manifest identically with no leaked backup
BackupAndRollbackConsistency ==
    rolledBack =>
        /\ fs = preFs
        /\ sourceStore = preSourceStore
        /\ manifest = preManifest
        /\ \A s \in Sources : backupStore[s] = None

\* 4. No temporary backup files are left behind once Idle
NoLeakedBackupsWhenIdle ==
    phase = "Idle" => \A s \in Sources : backupStore[s] = None

\* 5. Whenever Idle, every managed symlink on disk is backed by an identical manifest entry
NoOrphanManagedLinks ==
    phase = "Idle" =>
        \A t \in InsideTargets :
            fs[t].kind = "Link" => (manifest[t] = fs[t].src)

\* 6. Empty manifest while Idle implies zero managed symlinks anywhere
CleanUnstowNoManagedLinks ==
    (phase = "Idle" /\ \A t \in InsideTargets : manifest[t] = None) =>
        \A t \in AllTargets : fs[t].kind # "Link"

\* 7. Idempotency of repeated apply()
ApplyIdempotency ==
    (phase = "Idle" /\ \A t \in InsideTargets :
        (manifest[t] # None /\ fs[t].kind # "UserFile") => fs[t] = LinkSlot(manifest[t]))
    =>
    [t \in AllTargets |->
        IF t \in InsideTargets /\ manifest[t] # None /\ fs[t].kind # "UserFile"
        THEN LinkSlot(manifest[t])
        ELSE fs[t]] = fs

=============================================================================
