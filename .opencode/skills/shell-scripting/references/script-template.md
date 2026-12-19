# Tested Bash script template

A complete script that follows every rule in `SKILL.md`. It passes `shellcheck`, handles file names with spaces and newlines, is idempotent, supports `--dry-run`, returns exit code 2 for bad arguments and 1 for runtime failures, refuses to run twice at once, writes atomically, and leaves no temporary files behind. Copy it and replace the "work" section.

Contents: The template, What each part is for, How it was checked

## The template
```bash
#!/usr/bin/env bash
# Purpose: merge all non-empty *.txt files from a directory into one output file.
# Usage:   merge-text.sh [--dry-run] <input-dir> <output-file>
# Needs:   bash 4.4+ (empty arrays under set -u), GNU coreutils (find, sort, mktemp), flock
# Exit:    0 ok, 1 runtime failure, 2 bad arguments
set -euo pipefail

readonly SCRIPT_NAME="${0##*/}"
DRY_RUN=0
tmp=""

log() { printf '[%s] %s\n' "$(date +'%F %T')" "$*" >&2; }
die() { log "ERROR: $*"; exit 1; }
usage() {
  cat <<USAGE
Usage: ${SCRIPT_NAME} [--dry-run] <input-dir> <output-file>
Merges non-empty *.txt files from <input-dir> into <output-file> atomically.
  --dry-run   print what would happen, change nothing
  -h, --help  show this help
USAGE
}

cleanup() { [[ -z "$tmp" ]] || rm -f -- "$tmp"; }
trap cleanup EXIT

# --- arguments -------------------------------------------------------------
positional=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run) DRY_RUN=1 ;;
    -h|--help) usage; exit 0 ;;
    --) shift; positional+=("$@"); break ;;
    -*) usage >&2; exit 2 ;;
    *) positional+=("$1") ;;
  esac
  shift
done
[[ ${#positional[@]} -eq 2 ]] || { usage >&2; exit 2; }
input_dir="${positional[0]}"
output_file="${positional[1]}"

# --- validate early ----------------------------------------------------------
command -v flock >/dev/null || die "flock is required"
[[ -d "$input_dir" ]] || die "input directory not found: $input_dir"
out_dir="$(dirname -- "$output_file")"
[[ -d "$out_dir" && -w "$out_dir" ]] || die "output directory not writable: $out_dir"

# --- single instance ---------------------------------------------------------
lock_dir="${XDG_RUNTIME_DIR:-${TMPDIR:-/tmp}}"
exec 9>"${lock_dir}/${SCRIPT_NAME}.lock"
flock -n 9 || die "another instance is already running"

# --- work: files may contain spaces and newlines ----------------------------
files=()
while IFS= read -r -d '' f; do
  [[ -s "$f" ]] && files+=("$f")
done < <(find "$input_dir" -maxdepth 1 -type f -name '*.txt' -print0 | sort -z)

log "merging ${#files[@]} file(s) into ${output_file}"
if (( DRY_RUN )); then
  printf 'DRY-RUN: would merge: %s\n' "${files[@]}" >&2
  exit 0
fi

tmp="$(mktemp "${output_file}.XXXXXX")"
for f in "${files[@]}"; do cat -- "$f" >>"$tmp"; done
chmod 644 "$tmp"             # mktemp creates 0600; set the mode you intend
mv -- "$tmp" "$output_file"  # atomic: readers never see a half-written file
tmp=""
log "done"
```

## What each part is for
- **Header comment:** purpose, usage, required tools, and exit codes, so the next reader does not need to read the code.
- **`set -euo pipefail`:** fail on errors, unset variables, and failures inside pipes. `IFS` is left alone because every expansion is quoted.
- **`log`, `die`, `usage`:** diagnostics go to stderr so stdout stays clean for data.
- **`trap cleanup EXIT`:** removes the temporary file on success, failure, and interruption. The variable is cleared after the final `mv` so a successful run does not delete the result.
- **Argument loop:** handles `--dry-run`, `-h`, `--`, unknown options (exit 2), and checks the positional count.
- **Early validation:** required commands, input exists, output directory writable, before any work.
- **Lock:** `flock` on a file in a runtime directory that exists on any Linux system (`XDG_RUNTIME_DIR`, then `TMPDIR`, then `/tmp`). Never hard-code a directory that may not exist.
- **File loop:** `find -print0` with `read -d ''` copes with spaces and newlines in names, and `sort -z` keeps the order stable.
- **Atomic write:** `mktemp` next to the target, `chmod` to the intended mode (mktemp creates 0600), then `mv`.

## How it was checked
`shellcheck -s bash` clean. Run twice with identical output. `--dry-run` printed the plan and created nothing. No arguments returned 2, a missing directory returned 1. A second instance while the lock was held was refused. No `*.XXXXXX` temporary files remained.
