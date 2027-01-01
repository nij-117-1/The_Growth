# Notes: architecture

## Parts

- **Page** (`webui/src/app/(authenticated)/personal/notes/page.tsx`): a server page. Checks the person, copies in any older Brain Dump notes that are not yet copied, and renders the app. Shows a small notice if that copy failed.
- **NotesApp** (`webui/src/features/notes/components/NotesApp.tsx`, browser, about 1150 lines): the whole workspace. Holds the note list, the open note, the save queue, the dialogs and the notices. It is the main coordinator and the file to read first.
- **NotesSidebar** (`.../NotesSidebar.tsx`): the left column: quick capture, New note, Today, search, pinned notes, the tree, and the footer actions.
- **NoteTree** (`.../NoteTree.tsx`): the folder and note list, with arrow-key navigation, rename, move and trash from each row.
- **NoteHeader** (`.../NoteHeader.tsx`): the title bar of an open note: save status, Write and Read, pin, details, the more-actions menu and the formatting toolbar.
- **NoteEditor** (`.../NoteEditor.tsx`): the Markdown text editor, with Ctrl/⌘+S and a formatting shortcut set.
- **NotePreview** (`.../NotePreview.tsx`): the rendered note. Also changes task boxes in the note when they are ticked.
- **NoteSidePanel** (`.../NoteSidePanel.tsx`): outline, backlinks and tags.
- **QuickSwitcher, SearchResults, QuickCapture, EmptyState, MoveDialog, NameDialog, RecentlyDeletedDialog**: the switcher, search list, capture box, start screen, move, name and trash dialogs.
- **actions/notes.ts** (server actions): list, read, save, create, rename, move, trash, restore, search, pins, images. Each one gets the notes folder from the session.
- **actions/capture.ts** (server action): saves the quick-capture text as a new note.
- **lib/store.ts** (server-only): file operations. Reads the tree, reads and saves a note atomically, creates, renames and moves, and handles the trash.
- **lib/paths.ts** (server-only): name and path checks.
- **lib/notes-root.ts** (server-only): resolves the notes folder for the signed-in user.
- **lib/note-meta.ts** and **lib/markdown-prep.ts** (shared, pure): titles, headings, tags, wikilinks, link resolution and link renaming.
- **lib/search.ts** (shared, pure): matching of search words.
- **lib/note-tasks.ts** (shared, pure): finds to-do lines and ticks them.
- **lib/brain-dump-import.ts** and **lib/brain-dump-convert.ts** (server-only): copies older Brain Dump notes into the "Brain Dump" folder once each.
- **lib/pins.ts** (server-only): the pinned list.
- **lib/assets.ts** (server-only): image storage.
- **lib/templates.ts** (shared): the three start templates.
- **lib/new-note.ts** (server-only): creates a note without replacing an existing file.

## Server and browser split

- Files are only touched on the server. The browser sends paths and text, and the server checks each path before it touches the disk.
- The browser saves with a compare-and-swap: it sends the file's last-known modified time, and the server refuses the save if the file changed since.
- Saves are queued in the browser so that two saves never overlap.
- Why it matters: a note edited in another tab or device is not overwritten silently; the person is asked which version to keep.

## Request path

```
Page → validateIdentity → importBrainDump (once per new Brain Dump note) → NotesApp
Open note → readNoteAction → notes root (from session) → absoluteFor → assertNoSymlinks → read file → note text
Autosave → saveNoteAction → check name → compare modified time → write temp file → rename → new modified time
Delete → trashEntryAction → move file into the hidden trash folder → undo window
```

## Connections to other apps

- **Tasks** (`../tasks/README.md`): `syncNoteTasks` and `retargetNoteTasks` in the Tasks actions create tasks from to-do lines and send ticks back. Tasks and Notes are the only two stores that touch each other.
- **Brain Dump**: older notes are read from the Brain Dump tool's own store (`features/tools/brain-dump`) and copied once.
- **Feel and other apps**: none.
- **Activity log**: not used by Notes itself.

## AI and external calls

- No model call in the notes code. Searching `webui/src/features/notes` for model imports finds none.
- No outside service is called. Images are stored on the server, not sent elsewhere.
- Personal data: the text of notes, names, tags, pins and images. **eu-compliance-review applies** (retention, export, deletion and the trash).
