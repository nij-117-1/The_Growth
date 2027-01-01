# Tasks: design

## Layout

### Desktop

- Sidebar on the left (from the medium breakpoint), with the views, projects, labels and tools.
- Main column capped at a narrow-to-medium maximum width (`max-w-3xl`), with the header, the Today progress line, the quick-add box and the list.
- The task editor replaces the list in the main column and keeps the same width.
- Save sits at the top of the editor on desktop.

### Phone

- The sidebar becomes a drawer, opened from the menu.
- Four view tabs sit at the top in one row, each with its count on one line.
- The quick-add box is full width. Save is reachable at the bottom of a long editor.

## Patterns

- **Quick-add bar**: one input with an Add button, a visible hint line, and a preview of what was read.
- **List row**: a checkbox, the title, and a line of due date, priority and icons. Completed rows are muted.
- **Choice chips**: single-choice groups for due date, repeat, priority and reminder presets.
- **Editor sections**: Schedule and Organise are separate cards.
- **Sticky retry bar**: shown at the top when a save has failed.
- **Dialog**: a standard confirm dialog for delete, naming the task.
- **Toast**: a short message with an Undo action for completions, moves and saves.
- **Bulk bar**: a bar that appears at the bottom with the count and actions.

## Colour roles

- **Primary action**: "Add task" and "Save task" when there are changes.
- **Done**: a muted title and a filled check.
- **Overdue**: the meta line (due date or reminder) uses the danger colour. Urgent (P1) rows also use it for the priority icon.
- **Muted text**: hints, empty lines and the view purpose line.
- **Danger**: the retry bar border, delete actions.
- Theme tokens throughout (surface, border, muted, primary, destructive). No raw colour codes were found in the reviewed components.

## Type and spacing

- Page title large and bold, and on wider screens larger.
- Row titles at the base size; meta text small and muted.
- Inputs use the base size on phones so they do not zoom.

## Interaction rules

- **Destructive actions**: delete asks first and names the task, or gives the count for several. Completion and moves offer Undo instead.
- **Keeping input**: a failed save keeps the change on screen and offers "Try again" in the retry bar.
- **Progressive disclosure**: the paste prompt appears only for multi-line input; the reminder note and the subtask list appear when relevant.
- **Keyboard**: "n" focuses the quick-add box and "/" focuses the search, unless the person is typing. Ctrl+S saves the editor.
- **Screen readers**: the Today progress has a label and a value text; save and load errors are alerts; loading is a status.
- **Reduced motion**: no motion is used by the list.
- **Exceptions to `webui/AGENTS.md`**: the page file is marked "Adopted design (design-lab, 2026-12-30)". The code gives these reasons: on phones the view tabs keep each count on one line; Today ends with a next step (what is set for tomorrow) once the day is finished; the quick-add syntax hint is always visible, not only on focus.
