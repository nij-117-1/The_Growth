# Notes: review and upgrade

**Purpose:** write it down now, find it again later. Notes stay plain Markdown files.

## Problems found
- Phone: the toolbar filled the screen and the file list showed one row.
- Desktop: the panels ran below the fold.
- Folders could only be renamed or deleted with the keyboard.
- Undo history carried over between notes, so Ctrl+Z could put one note's text into another.
- Trashing the open note dropped text that was not saved yet.
- The reading view showed hidden task keys and `[!NOTE]` markers, and rewrote `[[links]]` inside code.
- Renaming a note broke the links pointing to it.

## Layout
- Three areas: note list, note, details. Phones show the list or the note, with a back button.
- The toolbar is replaced by a note header: title, save status, Write/Read, pin, More.
- Markdown source and side by side moved into the More menu.
- The writing view has no line numbers or code-style underlines, and follows the app theme.

## New features
- **One-click new note.** No dialog. The title is selected, ready to type over.
- **Rename in place** by editing the title.
- **Today:** opens or creates `Journal/YYYY-MM-DD.md`.
- **Templates:** meeting notes, to-do list, idea.
- **Formatting toolbar** and dictation; Ctrl/⌘+B and I.
- **Tick to-dos in the reading view.**
- **Links follow a renamed note.** This edits the other notes that link to it.
- **Create from quick open** (Ctrl/⌘+O) when no note has that name.
- **Row menu** on every note and folder: new note here, rename, move, trash.
- **Copy Markdown**, word count and last-edited time.

## Forms and feedback
- Names are checked before sending, and the message says which characters to remove.
- Dialogs select the existing text, clear errors while typing and show progress.
- Search shows "Searching…", a result count, marked matches and a clear button.
- A failed save offers "Try saving again". Closing the tab with unsaved text asks first.

## Defaults that changed
- The list sorts by last edit (name is one click away, and remembered).

## Limits
- Renaming a **folder** does not rewrite links written with a folder path, such as `[[Folder/Note]]`.
- The writing view still shows callouts as `!NOTE`; the reading view shows a label.

## Tests
From `webui/`:

```sh
node -e "require('jiti')(process.cwd())('./src/features/notes/lib/markdown-prep.test.ts')"
node -e "require('jiti')(process.cwd())('./src/features/notes/lib/note-tasks.test.ts')"
```
