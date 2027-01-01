# Notes: design

## Layout

### Desktop

- Three regions side by side: the note browser on the left, the note in the middle, and note details on the right from the extra-wide breakpoint.
- The whole page is capped at a very wide maximum (`max-w-[1600px]`).
- The browser is a bordered panel with its own scrolling list.
- The note area has a header, an optional alert, the editor or preview, and a footer.

### Phone

- One region at a time: the list or the note.
- "Back to all notes" returns from the note to the list.
- Details open as a sheet from the bottom, limited to 80% of the screen height.
- The floating Undo notice sits at the bottom of the screen, full width.

## Patterns

- **Browser panel**: bordered panel with a header of buttons, a search field, a pinned list, the tree and a footer of icon buttons.
- **Tree row**: a folder or note row with an indent, a chevron for folders, and a row menu.
- **Mode switch**: a two-segment control (Write, Read) in the header.
- **Toolbar**: a row of formatting icons under the header, with a scrolling container on narrow widths.
- **Start screen**: a dashed panel with a heading, a short line, two buttons and three template cards.
- **Dialog**: for names, folders, moves and the trash. The trash confirm uses the standard confirm dialog.
- **Sheet**: the note details on phones.
- **Notice**: a short status line at the top, and the Undo bar at the bottom.

## Colour roles

- **Primary action**: "New note" and the selected mode.
- **Secondary action**: "Today" and the footer icons.
- **Muted text**: hints, the start text and empty messages.
- **Warning**: pinned star (a warning token).
- **Danger**: save error, conflict alert and the "Move to trash" item.
- Surface and border tokens throughout. No raw colour codes were found in `NoteHeader.tsx` or `EmptyState.tsx`.

## Type and spacing

- Page heading large and bold. Section labels small, uppercase and muted.
- Templates: each card has a name, a hint, and a bordered example line.

## Interaction rules

- **Destructive actions**: "Move to trash" asks first and names the item; the notice offers Undo for about ten seconds. Permanent deletion is not offered on this page.
- **Keeping input**: a failed save keeps the text; a conflict keeps both versions until the person chooses.
- **Keyboard**: the tree supports arrow keys, Home and End, Enter to open, F2 to rename, M to move, and Delete to trash. The editor supports Ctrl/⌘+S, Ctrl/⌘+B and Ctrl/⌘+I. The shortcut list is on the page.
- **Screen readers**: the save status is a status region; errors use an alert region; the tree and the mode group have labels; the pinned state is exposed as a pressed button.
- **Progressive disclosure**: details are a side panel or a sheet; the shortcut list is a closed disclosure.
- **Exceptions to `webui/AGENTS.md`**: the start screen file (`EmptyState.tsx`) is marked "Adopted design (design-lab, 2026-12-30)". The code gives this reason: on phones the start screen takes its own height, so every template and the note list below it can be reached; each template shows a real example line.
