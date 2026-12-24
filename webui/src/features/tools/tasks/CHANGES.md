# Tasks area: review and upgrade (December 2026)

Purpose: one calm list so nothing slips. Capture a task in seconds, plan the day, finish it.

The layout and navigation were kept. The review was from the code; no screen was rendered.

## Added

- **Markdown notes.** Notes have Write and Preview. Preview uses the shared `MarkdownContent`, keeps single line breaks, and leaves math off so prices with `$` stay as typed. Checklists in the preview are read-only; use subtasks for steps to tick.
- **Date sections.** In the default sort, Today splits into Overdue and Today, Upcoming into days, and Completed into the day finished. "Move to today" sits on the Overdue heading.
- **Today's progress.** The Today list shows how many are finished and how many are left. Repeating tasks count through the new optional `lastDoneAt` field.
- **Paste a list.** Pasting several lines into quick-add asks first, then adds one task per line, with Undo. Bullets and numbers are removed, ticked lines skipped, 50 lines at most.
- **First run.** An empty account sees what the app is for in three steps, plus the existing example.
- **Rename subtasks** in place, with a done/total count. A subtask renamed to nothing is removed on save.
- **Row hints** for notes, and the day of a reminder when it differs from the due date.

## Changed

- **Back saves.** It used to ask to discard, while a sidebar link saved silently. Now every exit saves and offers Undo. There is no separate "discard" step.
- **Complete** moved to the top of the editor, beside Save.
- **Form errors** for the title and reminder show under their field.
- **Quick-add** closes its options on Escape. An empty search has "Clear search".
- **View descriptions** and the page description say what each list is for.

## Other forms in the area

- Counter, countdown, counter edit, reminder, and habit forms now move focus to the field that needs fixing.
- The reminder button says "Saving…" instead of "Adding…".
- The Reminders page explains how it differs from a task's own reminder.
- Counter and Reminders headings match the size used by the other pages.

## Shared component

- `components/ui/progress.tsx` now passes `value` to the root, so screen readers get the progress value.

## Not changed, worth doing later

- Task reminders only fire while Tasks is open. Background alerts need a server push.
- The JSON store has a per-user lock in one process only. Several server instances need a database.

## Promise Land joins Tasks

- The page is now `/tasks/promise-land`, listed in the Tasks sidebar. `/promise-land` redirects there. The main navigation entry stays and points to the new address.
- The Today view shows overdue and due goals and promises under the tasks, with Undo. They do not count towards the day's progress.
- Each open goal or promise, and the drawn one, has "Make a task". It opens a short form and adds the step to Today.
- Goals and promises keep their own storage and are not turned into tasks. The random draw is unchanged.

## Promise Land screen review

Reviewed from the code, not from a rendered screen.

- Removed the "Needs attention" box from this page. The list already puts overdue items first and marks them, so they showed twice. Today still shows it.
- The add form is one field and a button. Type and due date appear once you start. Type is two visible choices, and the field has voice input.
- Examples fill the form for an empty list.
- Marking done offers Undo.
- Form errors move focus to the field.
- The two columns depend on the space beside the sidebar, and the draw panel stays clear of the top bar.
- The heading matches the other Tasks pages. The Done section has a chevron.
