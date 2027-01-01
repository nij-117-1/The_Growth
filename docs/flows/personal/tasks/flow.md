# Tasks: flow

## Order of use

1. The person opens `/tasks`. The Inbox shows.
2. They type a task in the quick-add box and press Enter or Add task. The line is read for words such as "tomorrow" or "p1".
3. They switch to Today to see the day's plan, and tick tasks off as they finish them.
4. They open a task to add details, subtasks, a repeat, a reminder, a project or labels. Save keeps them on the same page.
5. They look at Upcoming to plan ahead, and Completed to see what is done.
6. They occasionally open Manage projects & labels to add or rename projects and labels.

### Branches

- **Pasted list**: a paste with more than one line asks "Add these N lines as separate tasks?". Up to 50 lines are taken.
- **Quick-add words**: "today", "tomorrow" or "tmr", "next week", "in N days" or "in N weeks", a weekday, a date as YYYY-MM-DD, "p1" to "p4", "#name" (a project) and "@name" (a label). Only names that exist are used; others stay in the title.
- **Completing a repeating task**: the task stays open and moves to its next date. The toast says when it comes back.
- **Completing a one-off task**: the task moves to Completed.
- **Today is finished**: the progress line changes to "All done for today. N finished." and offers the next step.
- **Save fails**: the bar "Your last change could not be saved. It is still on this screen. Check your connection." appears with "Try again".

## Page spec: Tasks list

### Identity

- Route: `/tasks` (with optional query parameters)
- Source: `webui/src/app/(authenticated)/tasks/page.tsx`, with `webui/src/features/tools/tasks/components/TasksPage.tsx`
- Route group: `(authenticated)`. Real URL without it: `/tasks`.
- Component type: server page with a client component tree. The Tasks layout is also a client shell.
- Page title: the name of the open list (from `scopeTitle`), the task's title when one is open, or "Manage projects & labels".
- Metadata title: "Tasks". Description: "One calm list so nothing slips: capture a task in seconds, plan your day, and finish it."

### Purpose

Capture tasks quickly, then plan, finish and review them in one calm list.

### Layout regions

1. Sidebar (wide screens): "Tasks" brand, "Add task" button, views, Projects, Labels, Tools.
2. Header: the list title and its purpose line.
3. Today progress line (Today view only, when there is something planned).
4. View tabs (phones only): Inbox, Today, Upcoming, Completed.
5. Quick-add box.
6. Search, sort and the list.
7. Bulk bar (when tasks are selected).
8. Footer and the retry bar (when a save fails).

### On-screen text

Sources: `webui/src/features/tools/tasks/components/TasksPage.tsx`, `TasksList.tsx`, `TasksSidebar.tsx`, `TaskComposer.tsx`, `TaskEditor.tsx`, `TaskNotes.tsx`, `ManageLists.tsx`, `BulkBar.tsx`, `TaskRow.tsx`; `.../lib/tasks.ts` (labels); `.../lib/recurrence.ts`; `.../lib/completion-toast.ts`; `webui/src/features/navigation/lib/nav-index.ts` (Tools).

- Sidebar brand: "Tasks". Button: "Add task". Navigation label: "Task lists and tools".
- Sidebar groups: "Projects", "Labels", "Tools". Empty: "No projects yet.", "No labels yet.". Link in Manage: "Manage projects & labels".
- Sidebar inline add placeholders: "Project name", "Label name". Buttons: "Add project", "Add label", "Cancel".
- Tools list: "Promise Land", "Reminders", "Counter & Countdown", "Daily Schedule", and "Task list" for the Tasks page itself.
- View names (titles): "Inbox", "Today", "Upcoming", "Completed".
- View purpose lines: Inbox: "Get it out of your head. Every open task lands here; sort it later." Today: "Your plan for the day. Finish these and you are done." Upcoming: "What is coming, day by day, so nothing surprises you." Completed: "Proof of progress: what you finished, newest first."
- Project or label lines: "Open tasks in this project." and "Open tasks with this label."
- Today progress: "All done for today. N finished." or "N finished today · M to go". Progress label: "Today's progress". Tomorrow lines: "Tomorrow is set: N task(s)." or "Nothing is set for tomorrow yet." Links: "See tomorrow" or "Plan tomorrow".
- View tabs label: "Task views".
- Quick-add: placeholder "Add a task…", label "New task", button label "Add task". Hint: "Write it the way you would say it, e.g. “Pay rent fri p1 #Home @bills”. Dates, p1 to p4, #project and @label are read for you. Paste a list to add several."
- Paste prompt: "Add these N lines as separate tasks?" (with "Only the first 50 are taken." when the limit applies). Buttons: "Add N tasks", "Cancel". Pasted list label: "Pasted lines".
- Quick-add result: "Added “{title}”" with Undo, and "Added N tasks".
- List search: label "Search all tasks"; placeholder "Search". Sort label "Sort" and select label "Sort tasks". Sort options: "Smart", "Due date", "Priority", "Newest", "Title A–Z".
- Empty states: inbox "Your inbox is clear. Add a task to get started." Today "Nothing due today. Enjoy the free time." Scoped "No open tasks here yet. Add one with the box above." Finished today "Everything for today is finished. Nice work." First-use card heading "One calm list, so nothing slips", lines "Capture anything the moment you think of it.", "Give it a date and see your plan in Today.", "Tick it off and watch the day fill up."
- Row labels (icon labels): "Repeats", "Reminder", "Has notes". Row menu: "Move to", "Delete".
- Completion toasts: "Completed “{title}”" or, for a repeating task, "Done for this round." plus " Next: {date}" when set. Undo button: "Undo".
- Editor: "Back to tasks"; title field label "Title". Save button: "Save task", "Saving…" or "Saved". Hint: "Press Ctrl + S or Enter in the title to save."
- Subtasks: "No subtasks yet."; input label "New subtask", placeholder "Name the next step", button "Add"; subtask input label "Subtask name"; remove label "Remove subtask {name}".
- Schedule: heading "Schedule". "Due date" chips: "No date", "Today", "Tomorrow", "Next week". Date field "Pick a date". "Repeat" chips: "Never", "Daily", "Weekly", "Monthly", "Yearly". Repeat hint: "Set a due date so the task knows when to repeat." Reminder field "Remind me at"; chips "In 1 hour", "Tomorrow 9:00", "No reminder". Reminder note: "Reminders pop up only while Tasks is open in this browser."
- Organise: heading "Organise". "Priority" chips: "P1 Urgent", "P2 High", "P3 Medium", "P4 Normal". "Project" picker; empty: "No projects yet." and "Create one in Manage projects & labels" link, then ", or type #Name in the quick-add box." "Labels": empty "No labels yet." with "Create one in Manage projects & labels" and ", or type @name in the quick-add box."
- Delete task button: "Delete task". Confirm title: "Delete “{title}”?" Description: "This task and its subtasks will be removed." Confirm button: "Delete".
- Notes: heading "Notes"; placeholder "Add details, links, or a checklist"; empty preview "Nothing to preview yet."
- Bulk bar: label "Actions for selected tasks", "Delete", "Cancel".
- Bulk delete confirm title: "Delete N tasks?" Description: "These tasks and their subtasks will be removed."
- Manage page: heading "Projects and labels". Inputs placeholders "New project" and "New label". Buttons "Add project" and "Add label". Delete label "Delete project {name}" or "Delete label {name}". Confirm title "Delete project “{name}”?" (or label). Messages: "A project named “{name}” already exists.", "Renamed to “{name}”".
- Save failure: "Your last change could not be saved. It is still on this screen. Check your connection." Button "Try again".
- Reminder note in the list (from the editor): as above.

### States

- **Empty**: the views show their empty lines above, and the first-use card in the Inbox with no tasks.
- **Loading**: "Loading tasks…" (read by screen readers). Skeleton rows show while loading.
- **Load error**: "Nothing has been changed. Try again to see your list." with a retry button; the page stays locked so an empty list is never saved.
- **Save error**: the sticky retry bar. Changes stay on screen and are sent again on retry.
- **Success**: the row or the editor shows the new state at once; the saved toast says "Your task changes were saved" with Undo in the editor.

### Actions

- **Enter or Add task** (quick-add): creates the task with the parsed words.
- **Tick the checkbox on a row**: completes or reopens the task. Completion has an Undo toast.
- **Open a row**: opens the editor (changes the URL).
- **Save task / Ctrl+S / Enter in the title**: saves the draft. The button shows "Saved" when nothing changed.
- **Back, sidebar link or browser Back from the editor**: saves the draft and offers Undo (the "Your task changes were saved" toast).
- **Delete task**: asks first; on confirm the task and its subtasks are removed and the editor closes.
- **Bulk Delete**: asks first with the count; confirm removes the selected tasks.
- **Bulk reschedule and Move to today**: move tasks to a date, with an Undo toast for about eight seconds.
- **Project or label add / rename / delete**: immediate, with a confirm for delete. Deleting a project or label removes it from tasks that used it.
- **Retry bar, Try again**: sends the queued changes again.

### Data on this page

See `data.md`: the task document, its projects and labels, and the note links.
