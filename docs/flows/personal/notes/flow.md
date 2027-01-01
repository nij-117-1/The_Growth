# Notes: flow

## Order of use

1. The person opens `/personal/notes`.
2. If there are no notes, the start screen offers New note, Today's journal and three templates.
3. They write a note. It saves as they type.
4. They can pin it, open the outline, link it, tag it, or move it into a folder.
5. They can delete it, and undo quickly, or restore it from Trash.

### Branches

- **No notes yet**: the start screen shows "Write your first note" and the templates.
- **Notes exist, none open**: the start screen shows "What’s on your mind?".
- **Searching**: the tree is replaced by search results; "Clear search" returns to the tree.
- **Phone**: the list or the note is shown, never both. "Back to all notes" returns to the list.
- **Save conflict**: a warning with two choices appears at the top of the note.
- **Save failed**: the status reads "Not saved" and the next change tries again.
- **Older Brain Dump notes failed to copy**: a status line says they are not here yet and will be tried again.

## Page spec: Notes

### Identity

- Route: `/personal/notes`
- Source: `webui/src/app/(authenticated)/personal/notes/page.tsx` (server page), `webui/src/features/notes/components/NotesApp.tsx` (browser).
- Route group: `(authenticated)`. Real URL without it: `/personal/notes`.
- Browser title: "Notes".
- Page description (metadata): "Write it down now, find it again later: private Markdown notes with search, links and to-dos."

### Purpose

Let the person write, find and connect their own notes in one private place.

### Layout regions

1. Heading block: "Notes" and one line.
2. Optional status line for an incomplete Brain Dump copy.
3. Left column (the browser): quick capture, the New note and Today buttons, search, pinned notes, the tree, and the footer actions.
4. Main column: the start screen when nothing is open, or the note header, the conflict alert, the editor or preview, and the note footer.
5. Right column (wide screens): note details.
6. Floating notices: "Moved … to the trash" with Undo, and short confirmations.

On phones, the left column and the main column are shown one at a time.

### On-screen text

Sources: `webui/src/app/(authenticated)/personal/notes/page.tsx` (heading and notice); `.../components/NotesApp.tsx` (notices and dialogs); `.../components/EmptyState.tsx`; `.../components/NotesSidebar.tsx`; `.../components/NoteHeader.tsx`; `.../components/NoteSidePanel.tsx`; `.../components/RecentlyDeletedDialog.tsx`; `.../components/QuickSwitcher.tsx`; `.../components/QuickCapture.tsx`; `.../lib/templates.ts`.

- Heading: "Notes". Line: "Write it down now, find it again later. Private to your account, and shared across all your skills."
- Brain Dump notice: "Some older Brain Dump notes are not here yet. They are safe, and will be tried again when you reload."
- Start heading: "What’s on your mind?" (notes exist) or "Write your first note" (none).
- Start text: "Get it out of your head now and find it again later. Notes save as you type, and are plain Markdown files you can export at any time."
- Start buttons: "New note", "Today’s journal". Sub-heading: "Or start from".
- Templates (name, hint, example): "Meeting notes", "Who, what was said, what happens next", "Sam, Priya · Decided: launch on Friday · Next: send the agenda". "To-do list", "Boxes you can tick, also shown in Tasks", "☑ Book dentist · ☐ Renew passport". "Idea", "Catch it before it slips away", "A reading corner by the window · First step: measure it". The example is labelled "Example: ".
- Quick capture label (hidden) and placeholder: "Quick capture: what’s on your mind?". Button: "Save note" (hover hint "Ctrl or ⌘ + Enter"). Success: "Saved to " followed by the note name.
- Sidebar buttons: "New note", "Today" (hover hint "Open today’s journal note"). Search placeholder and hidden label: "Search all notes". Clear button: "Clear search".
- Pinned heading: "Pinned".
- Footer icon labels: "New folder", "Find a note by name (Ctrl/⌘+O)", "Open trash", and the sort label "Sorted by last edit. Sort by name" or "Sorted by name. Sort by last edit". "Shortcuts" summary with: "Ctrl/⌘+O: find a note", "Ctrl/⌘+S: save now", "Ctrl/⌘+B, I: bold, italic", "In the list: F2 rename, M move, Delete trash", "Ctrl/⌘+click a [[link]] to open it".
- Tree label: "Notes and folders". Row action menu label: "Actions for {name}". Menu items: "New note here", "Rename…", "Move to folder…".
- Save status: "Saved", "Editing…", "Saving…", "Changed on disk", "Not saved".
- Mode group label "Write or read". Mode buttons "Write", "Read". Menu items "Formatted writing", "Markdown source", "Side by side".
- Pin buttons "Pin note", "Unpin note". Details button "Outline, links and tags". More menu label "More note actions".
- Conflict alert: "This note changed somewhere else after you opened it. Choose which version to keep." Buttons: "Use the other version", "Keep my version".
- Empty note text: "This note is empty. Switch to Write to add something."
- Loading: "Loading notes…".
- Trash confirm: title "Move “{name}” to the trash?" (folder or note). Description for a folder: "The folder and everything in it will move to the trash. You can restore it from Recently deleted." For a note: "The note will move to the trash. You can restore it from Recently deleted." Confirm button: "Move to trash".
- Undo notice: "Moved “{name}” to the trash." Button: "Undo".
- Trash dialog: title "Trash". Description: "Items stay here until you restore them. Restoring puts them back in their original folder." Empty: "Nothing is in the trash. Notes and folders you delete appear here." Restore button label: "Restore {name}".
- Restore notice: "Restored “{name}”."
- Details sheet: "Note details", "Outline, backlinks and tags for the open note." Outline empty: "Add a heading to see the outline." Backlinks empty: "No other note links here yet." Tags empty: "Type #tag in a note to tag it."
- Quick switcher: title "Open note". Placeholder "Type a note name…". Filter label "Filter notes". Hint "Recent notes first, then all notes." Empty "No notes match." Create option "Create note “{name}”".
- New folder dialog: title "New folder", button "Create folder". Description "Created in “{folder}”." or "Created in the top level of your notes."
- Rename dialog title: "Rename".
- Creation notice: "Created “{name}” in {folder or 'the top level'}."
- Save-before-action message: "Save your current note first. Its changes could not be saved."
- Search results label: "Search results".

### States

- **Empty (no notes)**: start screen with "Write your first note", the buttons and the templates.
- **Empty (notes exist, none open)**: start screen with "What’s on your mind?".
- **Loading**: "Loading notes…" in the list and in the note area.
- **Error while saving**: "Not saved" in the header, in red, plus the message from the action. The text stays in the editor.
- **Error when creating or moving**: a message from the server is shown at the top, such as "Save your current note first. Its changes could not be saved."
- **Conflict**: the alert above. Choosing either button resolves it.
- **Success**: the status reads "Saved". Creating a note opens it; moving or restoring shows a short notice.

### Actions

- **New note**: creates "Untitled" in the current folder, with its title ready to type over. If the current note cannot be saved first, the action stops with the message above.
- **Today**: opens today's note in the Journal folder, creating the folder and the note with "## Today" and an empty bullet the first time.
- **Template**: creates a note named for the template and today's date, with the template text.
- **Quick capture**: saves the typed text as a new note in the Brain Dump folder. Ctrl/⌘+Enter saves. The box is cleared on success.
- **Search**: finds notes by every word in their name or text. Escape clears the search.
- **Pin / Unpin**: adds or removes the note from the pinned list (up to 200 paths).
- **Rename, Move to folder, New note here, New folder**: open a small dialog and apply the change.
- **Move to trash**: asks first (confirm names the item). On confirm, the item moves to the trash, the note is saved first, and Undo is offered for about ten seconds.
- **Undo**: restores the last trashed item.
- **Restore (Trash)**: puts an item back in its original folder. Missing parent folders are created.
- **Save now (Ctrl/⌘+S)**: saves at once.
- **Use the other version / Keep my version**: resolves a conflict.

### Data on this page

See `data.md`: note files, folders, the trash, pins, the Journal and Brain Dump folders, and images.
