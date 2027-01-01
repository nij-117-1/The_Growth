# Notes: data

Notes keeps its data as plain files in one folder per person. There is no database. The notes folder is inside the app data folder set by `DATA_DIR`, under a folder for the user. The owner is always the signed-in username.

## Stored records

### 1. Note files (`*.md`)

- Storage: one file per note in the notes folder (and its sub-folders).
- Owner key: the username from the session. The notes folder is the only root the app reads or writes.
- Written by: the person, through saves (autosave, Ctrl/⌘+S), new note, quick capture, templates, Today, and the Brain Dump copy.
- Read by: the app on open, in search, and for the note list.
- Limits: 1,000,000 bytes (about 1 MB) per note. A larger note cannot be opened or saved. Listing reads up to 5000 entries and 12 folder levels.

File name rules (from `webui/src/features/notes/lib/paths.ts`):

- The name must not be empty, must be at most 120 characters, and must not start with a dot.
- The name must not contain `/ \ : * ? " < > |` or control characters.
- Notes end in `.md`. The `.md` is hidden in the list.

Fields of a note (as the app reads them, not a database record):

- **Name**: text. Required. Set by the person or the app (for example "Untitled", the template name and date, "Journal" date).
- **Body**: Markdown text. Set by the person. May be empty.
- **Modified time**: a number, used for the conflict check. Set by the file system.
- **Optional settings block (front matter)**: a block at the start of the file with `tags:` may list tags. Set by the person.
- **Inline parts** (read from the text): `#tag` words (letters first), `[[wikilink]]` targets, and headings. Set by the person.

Example (made-up values, labelled "Example"). The file is `Example: Meeting.md` in the notes folder, with this content:

```
Example:
**Date:** 2026-01-10

**People:** Sam, Priya

## Notes

- Agreed the plan

## Next steps

- [ ] Send the agenda

See [[Project plan]] #meeting
```

### 2. Folder layout and special folders

- **Journal**: created on first use of "Today". One note per day named `<YYYY-MM-DD>.md`.
- **Brain Dump**: holds quick-capture notes and older Brain Dump copies. Its name is a folder name, not a separate list.
- **assets**: holds uploaded images. Accepted types: PNG, JPEG, GIF and WebP. SVG is refused. Each image up to 5 MB.
- **.trash**: hidden. Holds deleted items. Each item is named with a time stamp and the original path (`<timestamp>__<encoded original path>`). Names longer than 240 characters cannot be moved to the trash.
- **Hidden items** (names starting with a dot) are not shown in the list. Symbolic links are not followed.

### 3. Pinned list (`.pins.json`)

- Storage: one file in the notes folder, a JSON list of note paths.
- Written by: the pin and unpin buttons.
- Limit: 200 paths. Duplicates are removed.
- If the file cannot be read, the list is treated as empty for display and the file is not replaced until a change is made.

Example (made-up values, labelled "Example"):

```
Example:
["Journal/2026-01-10.md", "Project plan.md"]
```

### 4. Brain Dump import record (`notes.brain-dump-import`)

- Storage: per-user JSON file, namespace `notes.brain-dump-import`, in the user-data folder.
- Written by: the copy run on page load. It maps each old Brain Dump note id to the path it was first copied to.
- Read by: the same copy run, to skip notes already copied.
- A note that was later edited, moved or deleted in Notes is not copied again.
- A note that fails is not recorded and is tried again on the next load.

Fields (from `ImportRecord`): `imported`, a map of the old note id (text) to the new path (text).

### 5. Old Brain Dump notes (read only)

- Read from the Brain Dump tool's own store. The old file is only read, and no existing file in Notes is replaced.

## Lifecycle

- **Created**: by New note, Today, templates, quick capture, and the Brain Dump copy.
- **Changed**: by each save. Saves are refused when the file changed on disk after the editor loaded it; the person then chooses which version to keep.
- **Deleted**: moved to `.trash` by Move to trash. Restored by the Trash dialog. Permanent removal was not found in the code read.
- **Exported**: the empty-state text says notes are plain Markdown files. The export path was not confirmed.
- **Old records**: trash items are kept until restored. Whether they expire was not confirmed (see Open questions in `README.md`).

## Links to other apps' data

- **Tasks**: to-do lines (`- [ ] …` with a hidden key) are matched to tasks in the Tasks store. Ticking a box in either place updates the other. See `../tasks/data.md`.
- **Pins** are stored as note paths. Whether a rename or move also updates the pinned list was not confirmed in the read.
