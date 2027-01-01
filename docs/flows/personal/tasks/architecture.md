# Tasks: architecture

## Parts

- **Layout** (`webui/src/app/(authenticated)/tasks/layout.tsx`): wraps every Tasks page in the Tasks workspace.
- **TasksWorkspace** (`webui/src/features/tools/tasks/components/TasksWorkspace.tsx`): the sidebar shell and the context provider that holds the store.
- **TasksSidebar** (`.../components/TasksSidebar.tsx`): the sidebar. Add task, the views, the projects and labels with inline add, and the Tools list.
- **Task page** (`webui/src/app/(authenticated)/tasks/page.tsx`): a server page that renders `TasksPage`.
- **TasksPage** (`.../components/TasksPage.tsx`): chooses what to show: the list, the editor, or Manage. Holds the bulk selection, delete confirmation and the Today progress line.
- **TasksList / TaskRow** (`.../components/TasksList.tsx`, `TaskRow.tsx`): the list with search, sort and the empty states. Each row has a checkbox, the title, the due date, the priority and icons for repeat, reminder and notes.
- **TaskComposer** (`.../components/TaskComposer.tsx`): the quick-add box. Shows the parsed result under the field, and handles pasted lists.
- **TaskEditor** and **TaskNotes** (`.../components/TaskEditor.tsx`, `TaskNotes.tsx`): one task's form: title, notes, subtasks, schedule, repeat, reminder, priority, project and labels, and delete.
- **ManageLists** (`.../components/ManageLists.tsx`): create, rename and delete projects and labels.
- **BulkBar, ConfirmDialog, Chips, DateTimeField** (`.../components/`): selection actions, the confirm dialog, the choice chips and the date field.
- **useTasks** (`.../hooks/useTasks.ts`): the client store. Loads the document, applies each change at once, queues the changes, and sends them to the server in order.
- **useReminderSync** (`.../hooks/useReminderSync.ts`): checks reminder times while the page is open.
- **quick-add.ts** (`.../lib/quick-add.ts`, pure): reads dates, priority, project and label words.
- **tasks.ts, task-ops.ts, recurrence.ts, list-view.ts, scope.ts, dates.ts, reminders.ts, notifications.ts** (`.../lib/`, pure): normalising, sorting and filtering, the operations on the document, repeats, the list groups, the URL scope, dates, reminder text, and browser notifications.
- **note-sync.ts** (`.../lib/note-sync.ts`, pure) and the sync actions in `actions.ts`: match to-do lines in notes to tasks.
- **actions.ts** (server actions): load the document, save a batch of operations, and sync notes.
- **lock.ts** (`.../lib/lock.ts`): the per-person lock used by the actions.

## Server and browser split

- The browser keeps the whole document in memory for instant updates. Each change is an operation (add, patch, remove, save project or label). Up to 100 operations go in one request.
- The server applies the operations to the stored copy under the person's lock, and returns the stored document. The browser then shows that result, so changes made in another tab also appear.
- If a request fails, the queue stays and a retry bar appears. The queue is sent again on Retry, when the browser is back online, or on the next change.
- Reminders are checked in the browser only. Nothing on the server sends a reminder.

## Request path

```
Page → loadTaskDocument → getCurrentIdentity → withLock → read tasks document → normalise → TasksPage
Change → store applies operation at once → queue → saveTaskOps → getCurrentIdentity → withLock → applyTaskOp on stored copy → write → return document
Sync note → syncNoteTasks → reconcile with note lines → write if changed → return box changes for the note
```

## Connections to other apps

- **Notes** (`../notes/README.md`): `syncNoteTasks`, `retargetNoteTasks` and `setNoteTaskChecked` read and write note files. A ticked box in a note ticks the task, and a ticked task ticks the note line.
- **Topic of the Day**: a task can mirror a topic of that app (`topicId`). Its completion follows the topic. Not documented here.
- **Promise Land, Reminders, Counters and Daily Schedule**: linked from the sidebar Tools list. Daily Schedule is documented in `../daily-schedule/README.md`.
- **Dashboard**: has a pending-tasks section (`features/dashboard/components/PendingTasksSection.tsx`). Its data source was not read for this document.

## AI and external calls

- The Tasks actions import the model client (`getCurrentIdentity` from `features/ai/lib/llm`) only to read the person's identity. No model is called from Tasks.
- No outside service is called. Reminders use the browser's own notification permission when the person allows it.
- Personal data: task titles, notes, dates, project and label names. **eu-compliance-review applies** (retention, deletion, and the note sync that reads note files).
