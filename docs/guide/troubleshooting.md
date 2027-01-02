# Troubleshooting & FAQ

Start any diagnosis with two read-only commands:

```bash
ais env --json
ais doctor --user --json
```

## Diagnose by Exit Code

| Exit Code | Meaning | First Check |
|---:|---|---|
| `1` | Runtime error or `ais doctor` found `missing`/`stale` links | Run `ais install` (or `ais install --global`) to recreate missing links |
| `2` | Invalid arguments, unknown tool/profile, invalid `--link-mode`, malformed config, or `NEEDS_INPUT` | Check `ais schema` for valid tool/flag names; remove `-i` in non-TTY/CI |
| `3` | Target conflict (real file/directory at target path, modified managed copy, or `PLUGIN_ABORTED`) | Inspect the target file; pass `--force` only if you want to overwrite, or check plugin hooks |
| `4` | Git operation, auth, or network failure | Check SSH keys / HTTPS tokens; run `ais git status --json` to inspect the cached repo |

## Common Issues

### Windows: Symlink creation fails (`EPERM`)

Windows without Developer Mode or Administrator privileges blocks native symlinks. Use `--link-mode auto` (the default, which falls back to directory junctions and SHA-256 protected copies) or explicitly choose `--link-mode copy`:

```bash
ais install --link-mode copy
```

See [Cross-Platform & Link Modes](/guide/link-modes).

### Warning: Project plugin skipped (untrusted)

By design, plugins declared in a repository's `ai-rules-sync.json` are never imported silently. Review the plugin source first, then opt in:

```bash
ais plugin list --json
ais --allow-plugins install
ais plugin trust ./scripts/my-plugin.mjs
```

To bypass all plugins while debugging:

```bash
ais --no-plugins doctor
```

### Broken or stale symlinks after `git clone` or repo reorganization

Run `ais doctor` to locate broken links and `ais install` to recreate them from `ai-rules-sync.json`:

```bash
ais doctor
ais install
```

### "Repository required" or wrong default repository

Check registered repositories and switch the active default:

```bash
ais ls
ais use <repo-name>
```

### `ais install --global` does nothing

Verify your user config path and contents:

```bash
ais config user-path
ais status --user
```

### Target conflict (`CONFLICT`, exit code `3`) on a managed copy

If you edited a `--link-mode copy` target locally, AIS detects the SHA-256 mismatch and refuses to overwrite your edits. Either move your edits upstream via `ais <tool> <subtype> import <name> --force`, or overwrite the local copy explicitly with `--force`.

## Getting Help

- Run `ais env` and include its output when reporting bugs.
- Open an issue at [github.com/lbb00/ai-rules-sync/issues](https://github.com/lbb00/ai-rules-sync/issues).
