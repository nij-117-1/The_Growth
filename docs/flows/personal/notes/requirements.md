# Notes: requirements

Status key: Built, Partial, Not built, Unknown.

## Functional

- **NOTES-FR-01**: The person can create a note, which opens with its name ready to type over.
  - Status: Built.
  - Acceptance: New note creates "Untitled" (or "Untitled 2" if taken) and opens it.
  - Source: `webui/src/features/notes/components/NotesApp.tsx` (`newNote`), `lib/store.ts`, `lib/new-note.ts`.
- **NOTES-FR-02**: Notes save as the person types, and Ctrl/⌘+S saves at once.
  - Status: Built.
  - Acceptance: after about 0.8 seconds with no typing the status reads "Saved"; Ctrl/⌘+S saves immediately.
  - Source: `NotesApp.tsx` (`AUTOSAVE_MS = 800`), `NoteEditor.tsx`.
- **NOTES-FR-03**: A save is refused when the file changed on disk, and the person chooses the version to keep.
  - Status: Built.
  - Acceptance: a change in another tab shows "This note changed somewhere else after you opened it. Choose which version to keep."
  - Source: `lib/store.ts` (`saveNote`), `NotesApp.tsx` (conflict alert).
- **NOTES-FR-04**: Folders can be created, renamed, moved, and nested.
  - Status: Built.
  - Acceptance: New folder creates a real folder; Move to folder moves a note or folder.
  - Source: `NotesApp.tsx`, `MoveDialog.tsx`, `lib/store.ts`.
- **NOTES-FR-05**: Deleting moves an item to the trash, with a ten-second Undo, and the trash can restore it.
  - Status: Built.
  - Acceptance: the confirm names the item; "Moved “…” to the trash." with Undo; Trash lists it and Restore puts it back.
  - Source: `NotesApp.tsx` (`handleDelete`, `undoDelete`), `lib/store.ts` (`trashEntry`, `restoreTrash`).
- **NOTES-FR-06**: Search finds notes by every word in their name or text.
  - Status: Built.
  - Acceptance: typing two words shows only notes containing both; Escape clears.
  - Source: `webui/src/features/notes/lib/search.ts`, `NotesApp.tsx`.
- **NOTES-FR-07**: Wikilinks, backlinks, outline and tags work from the note text.
  - Status: Built.
  - Acceptance: `[[Name]]` creates a link; the details panel lists the backlinks and headings; `#tag` appears in Tags.
  - Source: `lib/note-meta.ts`, `components/NoteSidePanel.tsx`.
- **NOTES-FR-08**: Today opens or creates today's journal note under Journal.
  - Status: Built.
  - Acceptance: the file is `Journal/<YYYY-MM-DD>.md` and has "## Today" on first creation.
  - Source: `NotesApp.tsx` (`openToday`).
- **NOTES-FR-09**: Quick capture saves one text as a new note in the Brain Dump folder.
  - Status: Built.
  - Acceptance: a saved capture shows "Saved to …" and the note is in the Brain Dump folder.
  - Source: `components/QuickCapture.tsx`, `actions/capture.ts`.
- **NOTES-FR-10**: Older Brain Dump notes are copied in once each, and failures are retried on the next load.
  - Status: Built.
  - Acceptance: a failed copy shows "Some older Brain Dump notes are not here yet…"; the next load retries it.
  - Source: `app/(authenticated)/personal/notes/page.tsx`, `lib/brain-dump-import.ts`.
- **NOTES-FR-11**: Pinned notes stay at the top of the browser.
  - Status: Built.
  - Acceptance: a pinned note appears under "Pinned" and the star shows it is pinned.
  - Source: `NotesSidebar.tsx`, `lib/pins.ts`.
- **NOTES-FR-12**: To-do lines sync with Tasks both ways.
  - Status: Built in code. Its full behaviour is described in the Tasks doc.
  - Acceptance: a `- [ ]` line in a note creates a task; ticking the task ticks the note line.
  - Source: `NotesApp.tsx` (`syncNoteTasks`, `toggleTaskAtLine`), `lib/note-tasks.ts`, `webui/src/features/tools/tasks/actions.ts`.
- **NOTES-FR-13**: Images can be pasted or dropped into a note, up to 5 MB, in PNG, JPEG, GIF or WebP.
  - Status: Built.
  - Acceptance: a pasted PNG appears as an image in the note; an SVG is refused.
  - Source: `NotesApp.tsx` (`uploadImage`), `lib/assets.ts`.
- **NOTES-FR-14**: The notes folder is only the signed-in person's own folder; paths that leave it are refused.
  - Status: Built.
  - Acceptance: a path with `..` is refused with "Names cannot start with a dot."
  - Source: `lib/paths.ts`, `lib/notes-root.ts`, `lib/store.ts`.

## Non-functional

- **NOTES-NFR-01 (privacy)**: notes are private to the account and are not sent to a model.
  - Status: Built. No model import in the notes code.
  - Source: search of `webui/src/features/notes`.
- **NOTES-NFR-02 (size)**: notes up to 1 MB; listing up to 5000 entries.
  - Status: Built.
  - Source: `lib/store.ts` (`MAX_NOTE_BYTES`, `MAX_ENTRIES`).
- **NOTES-NFR-03 (accessibility)**: keyboard tree navigation, labelled regions, status and alert regions.
  - Status: Built in code. Not run with a screen reader.
  - Source: `NoteTree.tsx`, `NoteHeader.tsx`, `NotesSidebar.tsx`.
- **NOTES-NFR-04 (retention)**: trash items expire or not.
  - Status: Unknown. No expiry code found in the read.
  - Source: `lib/store.ts` (`listTrash`).
- **NOTES-NFR-05 (export)**: the person can export notes.
  - Status: Unknown. The empty-state text says so; no export control was found.
  - Source: `components/EmptyState.tsx`.

## Open questions

- Trash expiry (NOTES-NFR-04).
- Export path (NOTES-NFR-05).
- Layout at phone and desktop widths; voice input in search.
