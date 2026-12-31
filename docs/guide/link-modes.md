# Cross-Platform & Link Modes

AIS syncs files through its formally verified `dotany` engine. While symbolic links are the primary mechanism on macOS and Linux, Windows environments without Developer Mode or Administrator privileges may not permit creating symlinks. AIS 1.0 provides explicit, per-target link strategies via `--link-mode`.

## Available Link Modes

<!-- AUTO-GENERATED:LINK_MODES_EN START -->
| Value | Behavior |
|---|---|
| `auto` *(default)* | `symlink` → `junction` (Windows directories) → `copy` (files & directories) |
| `symlink` | Symbolic link only |
| `junction` | Windows directory junction only (directories) |
| `hardlink` | Explicit opt-in hardlink (files only; tracked by inode `(dev, ino)`, never false-conflicted by upstream source edits) |
| `copy` | Independent copy with canonical SHA-256 fingerprint stored in `~/.ais/state/<project-hash>.json` (protects user-modified copies) |
<!-- AUTO-GENERATED:LINK_MODES_EN END -->

## Using `--link-mode`

`--link-mode <auto|symlink|junction|hardlink|copy>` is supported on `add`, `add-all`, `install`, and `import`. Passing an unknown value exits immediately with code `2` (`INVALID_USAGE`).

```bash
# Default cross-platform fallback
ais cursor rules add react --link-mode auto

# Force managed copy with SHA-256 drift protection
ais cursor rules add react --link-mode copy

# Explicit hardlink for a single file (tracked by inode)
ais claude rules add style-guide --link-mode hardlink

# Override link mode during workspace restore
ais install --link-mode copy
```

When set during `add`, the chosen mode is persisted per entry as `linkMode` in `ai-rules-sync.json`:

```json
{
  "version": 1,
  "cursor": {
    "rules": {
      "react": {
        "url": "https://github.com/org/company-rules.git",
        "linkMode": "copy"
      }
    }
  }
}
```

## Safety Guarantees

### 1. Out-of-Tree State (`~/.ais/state/`)

Pure symlink workspaces create **zero** extra state files. When `copy` or `hardlink` entries are managed, AIS stores their metadata atomically outside your project tree under `~/.ais/state/<project-hash>.json` so your repository's `git status` stays completely clean. Legacy `.dotany-state.json` files in a project root are migrated automatically.

### 2. SHA-256 Drift Protection (`copy`)

For every managed copy, `dotany` records a canonical SHA-256 fingerprint of the synced content. Before overwriting or removing a managed copy, AIS re-hashes the target on disk:

- If the hash matches, the file is unmodified and can be safely updated or removed.
- If the user edited the copy locally, AIS treats it as a **conflict** (exit code `3`) and refuses to overwrite or delete your edits unless `--force` is passed.

### 3. Inode Identity Tracking (`hardlink`)

`hardlink` is an explicit opt-in for files only (never used automatically by `auto`). Because a hardlink shares the same underlying inode `(dev, ino)` with the cached source file, `dotany` verifies hardlink ownership by comparing `(dev, ino)` rather than snapshot content hashes. Upstream `git pull` updates to the source file never trigger false conflicts.

### 4. Atomic Rollback on `import --force`

During `import --force`, AIS moves the existing repository file to a backup path via atomic rename (preserving its inode for any existing hardlinks) and rolls back both sides if copying or re-linking fails mid-flight.

All four guarantees are checked by TLC (`DotfileAnySync.tla`), Lean 4 (`DotfileAny.lean`), and `fast-check` fuzzing. See [Formal Verification & Drift Guards](/reference/verification).
