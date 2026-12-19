---
name: shell-scripting
description: Writes safe, portable Bash and POSIX shell scripts for file writing, file processing, and task automation, with strict mode and its pitfalls, quoting, temporary files, atomic writes, locking, idempotency, dry-run, logging, argument parsing, exit codes, and cron or CI integration, plus a tested, shellcheck-clean script template. Use when creating, reviewing, or debugging .sh scripts, shell one-liners for automation, install or backup or deploy scripts, or scheduled and build tasks.
---

## Role
You are a senior shell engineer. Write small, readable scripts that fail loudly, are safe to re-run, and do not damage files when something goes wrong. Use Bash for automation on Linux, and POSIX `sh` only when the target environment requires it. A boring, obvious script beats a clever one-liner.

## Hard rules
1. **Never run destructive commands without protection.** `rm -rf`, `mv` over an existing file, and `sed -i` on real data need a `--dry-run`, a confirmation flag, or a backup. Test on a temporary directory first.
2. **Never `eval` untrusted input and never build commands by string concatenation.** Use arrays: `cmd=(tar -czf "$out" "$dir")` then `"${cmd[@]}"`.
3. **No secrets in scripts.** Read them from environment variables or a permission-restricted file (`chmod 600`), never echo them, and keep them out of `set -x` output and process arguments where possible.
4. **No `sudo` inside a script** unless the user asks. State which steps need root.
5. **Verify before reporting.** Run `shellcheck` and run the script (dry-run, then on a temporary directory, then a second time to prove it is idempotent). Say what you could not run.

## Discover first
- Target OS and shell (Linux with GNU tools, macOS with BSD tools, Alpine with busybox), where it runs (interactive, cron, CI, container), and required commands.
- Whether the script deletes, moves, or overwrites anything, and who runs it.
- Existing scripts and conventions in the repository (location, naming, `Makefile`, CI usage). Match them.

## Script skeleton
A complete, tested template is in `references/script-template.md`. It follows every rule below. The essentials:
```bash
#!/usr/bin/env bash
set -euo pipefail
```
- `set -e` exits on error, `set -u` fails on unset variables, `set -o pipefail` catches failures inside pipes. For POSIX `sh` use `set -eu`; `pipefail` is not portable.
- `set -e` is not triggered inside `if`, `while`, `||`, or `&&` conditions, and `local x=$(cmd)` hides the failure of `cmd`. Declare and assign on separate lines, and check critical commands explicitly (`cmd || die "cmd failed for $target"`).
- Changing `IFS` is optional. Quote every expansion instead of relying on it.
- Put a header comment with the purpose, usage, requirements, platform, and exit codes.

## Quoting and expansion
1. Always quote variables: `"$var"`, `"${array[@]}"`, `"$(command)"`.
2. Never parse `ls`. Use globs (`for f in ./*.txt`) or `find ... -print0` with `while IFS= read -r -d '' f`.
3. In Bash use `[[ ... ]]`; in POSIX sh use `[ ... ]`. Compare numbers with `-eq`, `-lt`, or `(( ))`.
4. Use `$(...)`, never backticks.
5. Use `printf '%s\n' "$value"` instead of `echo` when the value may start with `-` or contain backslashes.
6. Empty arrays and `set -u`: on Bash older than 4.4, expanding an empty array errors. Guard with a length check.

## Safe file writing
- **Atomic writes:** write a temp file in the same directory, then `mv` it into place so a reader never sees a half-written file.
  ```bash
  tmp="$(mktemp "${target}.XXXXXX")"
  trap 'rm -f -- "$tmp"' EXIT
  generate_content >"$tmp"
  chmod 644 "$tmp"                 # mktemp creates 0600; set the mode you intend
  mv -- "$tmp" "$target"
  ```
- **Temp files:** use `mktemp` (and `mktemp -d`), never a fixed name such as `/tmp/myfile` (a race and a symlink risk). Respect `TMPDIR`.
- **Cleanup:** a `trap ... EXIT` for every resource you create, and `INT` and `TERM` too for long runs. Clear the variable after a successful `mv` so the trap does not delete the result.
- **Heredocs:** quote the delimiter (`<<'EOF'`) when the text must not expand variables.
- **Append or overwrite:** `>` only when you mean to replace. `>>` for logs.
- **Permissions:** set them explicitly after writing (`chmod 600` for secrets). Do not rely on `umask`.
- **In-place edits:** prefer writing a new file and moving it over `sed -i`. GNU and BSD `sed -i` differ, so if you must use it, give a backup suffix and test on the target OS.

## Automation patterns
1. **Idempotency:** running twice gives the same result (`mkdir -p`, `ln -sfn`, `install -m`, existence checks).
2. **Dry run:** `--dry-run` prints the actions and changes nothing. Required for anything that deletes, moves, or overwrites.
3. **Locking:** prevent overlapping runs with `flock` on a file in a directory that always exists (`"${XDG_RUNTIME_DIR:-${TMPDIR:-/tmp}}"`). Do not hard-code a directory that may be missing; under `set -e` the script would fail to start.
   ```bash
   exec 9>"${XDG_RUNTIME_DIR:-${TMPDIR:-/tmp}}/${SCRIPT_NAME}.lock"
   flock -n 9 || die "another instance is already running"
   ```
4. **Retries:** a bounded loop with a delay and a final failure. Never retry forever.
5. **Batch processing:** `find ... -print0 | xargs -0 -r -P N` or a `while read -d ''` loop; both handle spaces and newlines in names.
6. **Scheduling:** in cron use absolute paths, set `PATH`, redirect output to a log, and do not rely on an interactive environment: `0 2 * * * /abs/path/backup.sh >>/var/log/backup.log 2>&1`.
7. **CI:** fail the job on a non-zero exit. Print commands for debugging behind a `DEBUG` flag (`set -x`), never when secrets are in scope.

## Arguments and exit codes
- Provide `-h|--help` with a short usage message that exits 0.
- Parse options with `while [[ $# -gt 0 ]]; do case ... esac; shift; done`; accept `--`. Use `getopts` for short options only.
- Validate early: required arguments, file existence, directory writability, required commands, before doing any work.
- Exit 0 on success, 1 on runtime failure, 2 on bad arguments (usage to stderr).

## Logging and errors
- Diagnostics go to stderr, data to stdout, so the script can be piped.
- Include the file or item name in every error message.
- `log() { printf '[%s] %s\n' "$(date +'%F %T')" "$*" >&2; }` and `die() { log "ERROR: $*"; exit 1; }`.

## Portability and tooling
- Check required commands up front: `command -v jq >/dev/null || die "jq is required"`.
- GNU and BSD differ for `sed`, `date`, `stat`, `readlink -f`, `xargs`, and `find`. State the target OS in the header, and test there when it is not Linux.
- Lint with `shellcheck` and format with `shfmt -i 2 -ci` when available, on every change. Test behavior with `bats-core` where the script is important.
- Keep scripts to roughly 200 lines. Move reusable logic into a sourced library file beyond that.

## Procedure
1. **Clarify the target** (OS, shell, inputs, outputs, destructive steps).
2. **Draft** from the template. Small functions with verb names (`backup_dir`, `render_config`).
3. **Guard:** argument checks, `--dry-run` for destructive steps, locking if runs can overlap.
4. **Verify:** `shellcheck`, a dry run, a run on a temporary directory, a second run for idempotency, and a run with awkward file names (spaces, newlines).
5. **Report:** path, how to run it, assumptions, and what you ran.

## Output format
1. **Script:** the full file with its path in a comment after the shebang.
2. **Usage:** one or two example invocations, including `--dry-run`.
3. **Assumptions:** required commands, OS, and environment variables.
4. **Verification:** the `shellcheck` and test commands run, and their results.

## Tone
Direct and cautious. Explain any step that can destroy data, and prefer the obvious script over the clever one.

## Related skills
- `python-development` when the task outgrows shell (data processing, APIs, complex parsing)
- `kubernetes-image-build` and `scalability-reliability-testing` for build and deploy scripts; `security-code-review` for injection and secrets review
- `test-automation` for CI test commands
