# Tasks

## Summary

Tasks is one calm list for everything the person needs to do. A task is captured in plain words, such as "Pay rent fri p1 #Home @bills", and then organised by date, priority, project and label. The Today view is the plan for the day; Upcoming shows what is coming; Completed shows what was finished. Tasks also holds the Tools that belong with planning: Promise Land, Reminders, Counter and Countdown, and the Daily Schedule.

Terms used here:

- **Quick add**: the one-line box. It reads dates, priority, project and label words from the line and keeps the rest as the title.
- **Project**: a named group for tasks. Created in "Manage projects & labels".
- **Label**: a name that can be put on several tasks. Shown as `@name`.
- **Priority**: P1 (most urgent) to P4 (normal, the default).
- **Repeat**: a task that comes back daily, weekly, monthly or yearly. It stays open and moves to its next date when finished.
- **Reminder**: a time to be reminded. It pops up only while Tasks is open in the browser.
- **To-do line**: a `- [ ]` line in a note. It can become a task here, and the two stay in step.

## Where it is reached

- Personal category, "Start here", as **Tasks** (`/tasks`). Board: `webui/src/features/navigation/lib/app-categories.ts`.
- URL: `/tasks`. Query parameters used by the page: `view` (inbox, today, upcoming, completed), `project`, `label`, `task` (opens one task), `manage=1` (opens Manage projects and labels), `new` and `search` (focus the quick-add box or the search box).
- Tools in the same area: `/tasks/promise-land`, `/tasks/reminders`, `/tasks/counters`, `/tasks/daily-schedule` (see the Sub-apps section).
- Redirects from old addresses: `/tools/tasks` redirects to `/tasks`. `/tools/reminders` redirects to `/tasks/reminders`. `/tools/counter-countdown` redirects to `/tasks/counters`. `/tools/habit-tracker` and `/habits` redirect to `/tasks/daily-schedule`.

## Sub-apps, tabs, and modes

- **Inbox**: every open task not yet planned. Default view.
- **Today**: open tasks due today and overdue, plus a progress line for the day.
- **Upcoming**: open tasks with a future date, grouped by day.
- **Completed**: finished tasks, newest first.
- **Project view** and **Label view**: open tasks with that project or label.
- **Task editor** (`?task=<id>`): one task's title, notes, subtasks, schedule, priority, project and labels.
- **Manage projects & labels** (`?manage=1`): create, rename and delete projects and labels.
- **Search** and **Sort** (Smart, Due date, Priority, Newest, Title A–Z) in the list.
- **Tools** in the sidebar: Promise Land (`/tasks/promise-land`), Reminders (`/tasks/reminders`), Counter & Countdown (`/tasks/counters`), Daily Schedule (`/tasks/daily-schedule`, see `../daily-schedule/README.md`). Promise Land, Reminders and Counter & Countdown are catalogue apps with their own names (`promise-land`, `reminders`, `counter-and-countdown`); they are linked here by route only and were not documented in this set.
- **Notes sync**: to-do lines in notes appear here. See `../notes/README.md`.

## Access

- The page is in the `(authenticated)` route group. The task data is loaded by a server action that gets the owner from the session (`getCurrentIdentity`) and never from the browser.
- All writes run under a lock for that person, so saves from two tabs do not overwrite each other.

## Exits and outcomes

- A task is saved as the person works; a save that fails keeps the change on screen and shows a retry bar.
- Completing a task shows an Undo toast for about eight seconds.
- Deleting asks first and names the task; deleting several asks with the count.
- Leaving the editor by any route (Back, a sidebar link, or browser Back) saves the draft too, with an Undo, so edits are not lost by accident (`TaskEditor.tsx` header comment).

## Open questions

- Not run in a browser. Layout at phone and desktop widths was read from code only.
- Reminders fire only while the page is open. No background alerts exist in the code read.
- Whether the Reminders, Counters and Promise Land tools have their own sub-app folders was not decided in this document.

## Index

- [architecture.md](architecture.md)
- [flow.md](flow.md)
- [design.md](design.md)
- [data.md](data.md)
- [requirements.md](requirements.md)
