# Notes

## Summary

Notes is a private writing space. A person writes Markdown notes, organises them in folders, finds them by name or text, links them with `[[wikilinks]]`, and tags them with `#tags`. Each note is a real `.md` file saved in the person's own notes folder on the server. Notes saves as the person types. A to-do line (`- [ ]`) in a note can also appear as a task in the Tasks area, and ticking it in either place updates the other.

Terms used here:

- **Note**: one `.md` file. Its name is the title shown in the list.
- **Folder**: a real folder in the notes folder. Folders can be nested.
- **Wikilink**: `[[Note name]]` in a note. It links to another note.
- **Backlink**: a note that links to the open note.
- **Trash**: a hidden place where deleted notes and folders wait until restored.
- **Journal note**: the note for today, `Journal/<date>.md`, made by the "Today" button.
- **Quick capture**: a box that saves one text as a new note in the Brain Dump folder.

## Where it is reached

- Personal category, "Start here", as **Notes** (`/personal/notes`). Board: `webui/src/features/navigation/lib/app-categories.ts`.
- URL: `/personal/notes`.
- The page is listed among the Personal tools in the category.
- Redirects from old addresses: none found for `/personal/notes`. Older Brain Dump notes are copied into this app when the page loads (see Sub-apps).

## Sub-apps, tabs, and modes

- **Write / Read** (a two-way switch in the note header): "Write" shows the editor; "Read" shows the rendered note.
- **Formatted writing**, **Markdown source**, **Side by side** (in the "More note actions" menu): three ways of writing. "Side by side" is hidden on phones.
- **Note details** (a side panel on wide screens, a sheet on smaller ones): the outline, backlinks and tags of the open note.
- **Quick switcher** ("Open note", Ctrl/⌘+O): finds a note by name and can create one.
- **Trash** ("Trash" dialog): restore deleted notes and folders.
- **Brain Dump import**: on each page load, older Brain Dump notes that were not yet copied are copied into the "Brain Dump" folder. This is not a separate app. Its data is described in `data.md`.
- **Quick capture**: a box above the note list. Its text is saved as a new note in the "Brain Dump" folder.
- **Tasks sync**: to-do lines in notes appear in the Tasks area. See `../tasks/README.md`.
- **Image attachments**: pasted or dropped images are stored in the notes folder's `assets` folder.

All modes show the same note. They share the same file.

## Access

- The page is in the `(authenticated)` route group. The server page calls `validateIdentity()`, and the notes folder is resolved from the signed-in username only.
- The notes folder name is checked: usernames must be letters, digits, `_`, `.` or `-`, up to 64 characters.
- Every path the browser sends is checked on the server. A path that leaves the notes folder, or that goes through a symbolic link, is refused.

## Exits and outcomes

- A note is saved on each pause in typing (about 0.8 seconds after the last change), on Ctrl/⌘+S, or when the person leaves the note.
- A conflict (the file changed somewhere else) stops the save and asks the person to choose which version to keep.
- Deleting a note moves it to the trash; "Undo" appears for about ten seconds.
- A tick in a note's to-do line updates the matching task, and the reverse.

## Open questions

- Not run in a browser. Layout at phone and desktop widths was read from code only.
- Trash retention: the trash is not emptied by any code found in the read. Whether items ever expire was not confirmed.
- Export: the empty-state text says notes can be exported at any time. No export control was found in the read; the path to it was not confirmed.
- The search box uses a voice input control (`VoiceInput`). Its behaviour was not read.

## Index

- [architecture.md](architecture.md)
- [flow.md](flow.md)
- [design.md](design.md)
- [data.md](data.md)
- [requirements.md](requirements.md)
