# Tasks: requirements

Status key: Built, Partial, Not built, Unknown.

## Functional

- **TASKS-FR-01**: A task can be captured in one line, and quick-add reads dates, priority, project and label words.
  - Status: Built.
  - Acceptance: "Call Ravi tomorrow p1 #Work" gives title "Call Ravi", tomorrow's date, P1, and the Work project if it exists.
  - Source: `webui/src/features/tools/tasks/lib/quick-add.ts`, `components/TaskComposer.tsx`.
- **TASKS-FR-02**: A multi-line paste offers to add each line as a task, up to 50 lines.
  - Status: Built.
  - Acceptance: a paste of three lines shows "Add these 3 lines as separate tasks?".
  - Source: `TaskComposer.tsx`, `lib/list-view.ts` (`MAX_PASTED_TASKS = 50`).
- **TASKS-FR-03**: Inbox, Today, Upcoming and Completed views show the right tasks.
  - Status: Built.
  - Acceptance: a task due tomorrow is in Upcoming, not in Today.
  - Source: `lib/tasks.ts` (`filterTasks`), `lib/list-view.ts`, `components/TasksPage.tsx`.
- **TASKS-FR-04**: Today shows a progress line and, once finished, the tomorrow line.
  - Status: Built.
  - Acceptance: with one task finished and one to go, the text reads "1 finished today · 1 to go".
  - Source: `TasksPage.tsx`.
- **TASKS-FR-05**: Completing a task shows an Undo; a repeating task moves to its next date.
  - Status: Built.
  - Acceptance: a daily task due today, once ticked, is due tomorrow and the toast says "Done for this round. Next: …".
  - Source: `lib/recurrence.ts`, `lib/completion-toast.ts`, `TasksPage.tsx`.
- **TASKS-FR-06**: A task has a title, notes, subtasks, due date, repeat, reminder, priority, project and labels.
  - Status: Built.
  - Acceptance: each field can be set in the editor and is kept after Save.
  - Source: `components/TaskEditor.tsx`, `types.ts`.
- **TASKS-FR-07**: Projects and labels can be created, renamed and deleted, with unique names.
  - Status: Built.
  - Acceptance: a duplicate name is refused with "A project with this name already exists." in the add field; renaming to a taken name shows "A project named “Name” already exists."
  - Source: `components/ManageLists.tsx`, `components/TasksSidebar.tsx`.
- **TASKS-FR-08**: Reminders pop up only while the page is open, with an in-app message and a browser notification when allowed.
  - Status: Built as coded. Background alerts are not built.
  - Acceptance: a reminder that comes due while the page is open shows an in-app message; with the page closed nothing fires.
  - Source: `lib/notifications.ts`, `hooks/useReminderSync.ts`, `TaskEditor.tsx` (note under "Remind me at").
- **TASKS-FR-09**: Deleting asks first and names the task; bulk delete asks with the count.
  - Status: Built.
  - Source: `TasksPage.tsx`, `TaskEditor.tsx`, `components/ConfirmDialog.tsx`.
- **TASKS-FR-10**: Changes are saved to the person's own document, and a failed save keeps the change on screen with a retry.
  - Status: Built.
  - Acceptance: with the server unreachable, the retry bar "Your last change could not be saved…" appears and the change stays visible.
  - Source: `hooks/useTasks.ts`, `actions.ts` (`saveTaskOps`), `TasksPage.tsx`.
- **TASKS-FR-11**: To-do lines in notes and ticks in either place stay in step.
  - Status: Built in code. Not exercised in a browser.
  - Source: `lib/note-sync.ts`, `actions.ts` (`syncNoteTasks`, `setNoteTaskChecked`).
- **TASKS-FR-12**: Keyboard shortcuts "n" (new task) and "/" (search) work when not typing.
  - Status: Built.
  - Source: `TasksPage.tsx` (`useTaskShortcuts`).
- **TASKS-FR-13**: No model is called from Tasks.
  - Status: Built.
  - Source: `webui/src/features/tools/tasks` search for model calls: none except the identity helper.

## Non-functional

- **TASKS-NFR-01 (accessibility)**: labelled controls, status and alert regions, keyboard shortcuts with a focus move.
  - Status: Built in code. Not run with a screen reader.
  - Source: `TasksPage.tsx`, `TaskComposer.tsx`, `TaskEditor.tsx`.
- **TASKS-NFR-02 (data safety)**: load failures lock the page so an empty list is never saved; writes are serial per person.
  - Status: Built.
  - Source: `hooks/useTasks.ts` (`applyLoad`), `lib/lock.ts`, `actions.ts`.
- **TASKS-NFR-03 (limits)**: up to 100 operations a request; up to 50 pasted lines.
  - Status: Built. The total number of tasks allowed was not found.
  - Source: `lib/task-ops.ts` (`MAX_OPS_PER_REQUEST`), `lib/list-view.ts`.

## Open questions

- Total task limit and retention of completed tasks (not found in the read).
- Reminders that fire only while the page is open: a product decision recorded in code; not changed here.
- Layout at phone and desktop widths was not run.
