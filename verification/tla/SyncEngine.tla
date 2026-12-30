---------------------------- MODULE SyncEngine ----------------------------
EXTENDS FiniteSets, TLC

CONSTANTS Slots, Sources

None == "None"

EmptySlot == [kind |-> "Empty", src |-> None]
UserFileSlot == [kind |-> "UserFile", src |-> None]
BrokenLinkSlot == [kind |-> "BrokenLink", src |-> None]
LinkSlot(s) == [kind |-> "Link", src |-> s]

SlotStates ==
    {EmptySlot, UserFileSlot, BrokenLinkSlot}
    \cup [kind : {"Link"}, src : Sources]

Phases ==
    {"Idle", "AddingLink", "ImportingRemoved", "Applying"}

VARIABLES
    fs,           \* [Slots -> SlotStates]
    manifest,     \* [Slots -> Sources \cup {None}]
    userSlots,    \* SUBSET Slots: unmanaged real user files
    phase,        \* Current execution phase of the sync engine
    activeSlot,   \* Slot currently undergoing a multi-step op
    activeSrc,    \* Source currently being linked/imported
    preFs,        \* Snapshot of fs before current op (for rollback verification)
    preManifest,  \* Snapshot of manifest before current op
    pendingApply, \* Remaining slots in an in-flight apply() pass
    rolledBack    \* TRUE immediately after a failure-induced rollback

vars == <<fs, manifest, userSlots, phase, activeSlot, activeSrc,
          preFs, preManifest, pendingApply, rolledBack>>

Init ==
    /\ fs = [s \in Slots |-> EmptySlot]
    /\ manifest = [s \in Slots |-> None]
    /\ userSlots = {}
    /\ phase = "Idle"
    /\ activeSlot = None
    /\ activeSrc = None
    /\ preFs = [s \in Slots |-> EmptySlot]
    /\ preManifest = [s \in Slots |-> None]
    /\ pendingApply = {}
    /\ rolledBack = FALSE

\* Environment creates an unmanaged real user file in an empty slot
CreateUserFile(s) ==
    /\ phase = "Idle"
    /\ fs[s] = EmptySlot
    /\ manifest[s] = None
    /\ fs' = [fs EXCEPT ![s] = UserFileSlot]
    /\ userSlots' = userSlots \cup {s}
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<manifest, phase, activeSlot, activeSrc, preFs, preManifest, pendingApply>>

\* Environment creates a stale/dangling symlink in an empty slot
CreateBrokenLink(s) ==
    /\ phase = "Idle"
    /\ fs[s] = EmptySlot
    /\ manifest[s] = None
    /\ fs' = [fs EXCEPT ![s] = BrokenLinkSlot]
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<manifest, userSlots, phase, activeSlot, activeSrc, preFs, preManifest, pendingApply>>

\* Step 1 of DotfileManager.add(src, { alias: s }):
\* If a real user file sits at s, conflict -> skip without touching fs or manifest.
\* Otherwise create/replace symlink and enter AddingLink (before manifest.write).
BeginAdd(s, src) ==
    /\ phase = "Idle"
    /\ IF fs[s].kind = "UserFile"
       THEN /\ rolledBack' = FALSE
            /\ UNCHANGED <<fs, manifest, userSlots, phase, activeSlot, activeSrc, preFs, preManifest, pendingApply>>
       ELSE /\ preFs' = fs
            /\ preManifest' = manifest
            /\ fs' = [fs EXCEPT ![s] = LinkSlot(src)]
            /\ phase' = "AddingLink"
            /\ activeSlot' = s
            /\ activeSrc' = src
            /\ rolledBack' = FALSE
            /\ UNCHANGED <<manifest, userSlots, pendingApply>>

\* Step 2a of add(): manifest.write succeeds
CommitAdd ==
    /\ phase = "AddingLink"
    /\ manifest' = [manifest EXCEPT ![activeSlot] = activeSrc]
    /\ phase' = "Idle"
    /\ activeSlot' = None
    /\ activeSrc' = None
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<fs, userSlots, preFs, preManifest, pendingApply>>

\* Step 2b of add(): manifest.write fails -> restoreSymlinkState rolls back fs[activeSlot]
FailAddAndRollback ==
    /\ phase = "AddingLink"
    /\ fs' = [fs EXCEPT ![activeSlot] = preFs[activeSlot]]
    /\ phase' = "Idle"
    /\ activeSlot' = None
    /\ activeSrc' = None
    /\ rolledBack' = TRUE
    /\ UNCHANGED <<manifest, userSlots, preFs, preManifest, pendingApply>>

\* Step 1 of DotfileManager.import(s, src): copy user file to source, remove original
BeginImport(s, src) ==
    /\ phase = "Idle"
    /\ fs[s].kind = "UserFile"
    /\ preFs' = fs
    /\ preManifest' = manifest
    /\ fs' = [fs EXCEPT ![s] = EmptySlot]
    /\ phase' = "ImportingRemoved"
    /\ activeSlot' = s
    /\ activeSrc' = src
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<manifest, userSlots, pendingApply>>

\* Step 2a of import(): symlink & manifest.write both succeed (file is now managed)
CommitImport ==
    /\ phase = "ImportingRemoved"
    /\ fs' = [fs EXCEPT ![activeSlot] = LinkSlot(activeSrc)]
    /\ manifest' = [manifest EXCEPT ![activeSlot] = activeSrc]
    /\ userSlots' = userSlots \ {activeSlot}
    /\ phase' = "Idle"
    /\ activeSlot' = None
    /\ activeSrc' = None
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<preFs, preManifest, pendingApply>>

\* Step 2b of import(): doLink or manifest.write fails -> restore original UserFile
FailImportAndRollback ==
    /\ phase = "ImportingRemoved"
    /\ fs' = [fs EXCEPT ![activeSlot] = UserFileSlot]
    /\ phase' = "Idle"
    /\ activeSlot' = None
    /\ activeSrc' = None
    /\ rolledBack' = TRUE
    /\ UNCHANGED <<manifest, userSlots, preFs, preManifest, pendingApply>>

\* DotfileManager.remove(s): unlink ONLY if symlink, NEVER remove UserFile
Remove(s) ==
    /\ phase = "Idle"
    /\ fs' = IF fs[s].kind = "UserFile" THEN fs ELSE [fs EXCEPT ![s] = EmptySlot]
    /\ manifest' = [manifest EXCEPT ![s] = None]
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<userSlots, phase, activeSlot, activeSrc, preFs, preManifest, pendingApply>>

\* DotfileManager.unstow(): remove all manifest-tracked symlinks, never touch UserFile
Unstow ==
    /\ phase = "Idle"
    /\ fs' = [s \in Slots |->
                IF manifest[s] # None /\ fs[s].kind # "UserFile"
                THEN EmptySlot
                ELSE fs[s]]
    /\ manifest' = [s \in Slots |-> None]
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<userSlots, phase, activeSlot, activeSrc, preFs, preManifest, pendingApply>>

\* DotfileManager.apply(): idempotently reconcile all manifest entries
BeginApply ==
    /\ phase = "Idle"
    /\ pendingApply' = {s \in Slots : manifest[s] # None}
    /\ phase' = "Applying"
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<fs, manifest, userSlots, activeSlot, activeSrc, preFs, preManifest>>

StepApply(s) ==
    /\ phase = "Applying"
    /\ s \in pendingApply
    /\ fs' = IF fs[s].kind = "UserFile"
              THEN fs
              ELSE [fs EXCEPT ![s] = LinkSlot(manifest[s])]
    /\ pendingApply' = pendingApply \ {s}
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<manifest, userSlots, phase, activeSlot, activeSrc, preFs, preManifest>>

FinishApply ==
    /\ phase = "Applying"
    /\ pendingApply = {}
    /\ phase' = "Idle"
    /\ rolledBack' = FALSE
    /\ UNCHANGED <<fs, manifest, userSlots, activeSlot, activeSrc, preFs, preManifest, pendingApply>>

Next ==
    \/ \E s \in Slots : CreateUserFile(s)
    \/ \E s \in Slots : CreateBrokenLink(s)
    \/ \E s \in Slots, src \in Sources : BeginAdd(s, src)
    \/ CommitAdd
    \/ FailAddAndRollback
    \/ \E s \in Slots, src \in Sources : BeginImport(s, src)
    \/ CommitImport
    \/ FailImportAndRollback
    \/ \E s \in Slots : Remove(s)
    \/ Unstow
    \/ BeginApply
    \/ \E s \in Slots : StepApply(s)
    \/ FinishApply

Spec == Init /\ [][Next]_vars

\* ==================== SAFETY & RECOVERY INVARIANTS ====================

TypeOK ==
    /\ fs \in [Slots -> SlotStates]
    /\ manifest \in [Slots -> Sources \cup {None}]
    /\ userSlots \subseteq Slots
    /\ phase \in Phases
    /\ activeSlot \in Slots \cup {None}
    /\ activeSrc \in Sources \cup {None}
    /\ pendingApply \subseteq Slots
    /\ rolledBack \in BOOLEAN

\* 1. Pre-existing unmanaged user files are NEVER destroyed or overwritten
UserFilePreservation ==
    \A s \in userSlots :
        (phase = "ImportingRemoved" /\ activeSlot = s) \/ (fs[s] = UserFileSlot)

\* 2. Any failed operation rolls back cleanly to the exact pre-operation state
RollbackConsistency ==
    rolledBack => (fs = preFs /\ manifest = preManifest)

\* 3. Whenever Idle, every managed symlink on disk is backed by an identical manifest entry
NoOrphanManagedLinks ==
    phase = "Idle" =>
        \A s \in Slots :
            fs[s].kind = "Link" => (manifest[s] = fs[s].src)

\* 4. After Unstow (empty manifest while Idle), zero managed symlinks remain on disk
CleanEmptyManifestHasNoManagedLinks ==
    (phase = "Idle" /\ \A s \in Slots : manifest[s] = None) =>
        \A s \in Slots : fs[s].kind # "Link"

\* 5. Idempotency: applying over an already-synced Idle state is a pure no-op
ApplyIdempotency ==
    (phase = "Idle" /\ \A s \in Slots :
        (manifest[s] # None /\ fs[s].kind # "UserFile") => fs[s] = LinkSlot(manifest[s]))
    =>
    [s \in Slots |->
        IF manifest[s] # None /\ fs[s].kind # "UserFile"
        THEN LinkSlot(manifest[s])
        ELSE fs[s]] = fs

=============================================================================
