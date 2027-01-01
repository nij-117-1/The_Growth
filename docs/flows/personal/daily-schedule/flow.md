# Daily Schedule: flow

## Order of use

1. The person opens `/tasks/daily-schedule`. The Today tab shows.
2. If there are no tasks, the starter examples show. One tap adds one.
3. They tick tasks as they are done, or press + and − on a counted task.
4. They check the Dashboard to see streaks and rates, or open one task for its detail.
5. On Manage they add, edit, pause (archive), restore or delete tasks.

### Branches

- **No tasks**: the Today tab shows "Plan your day once, repeat it" and the five starters.
- **Nothing due today**: the headline reads "Nothing due. Enjoy the rest."
- **Some done**: the headline reads "N of M done. Every one counts."
- **All done today**: "All done for today. Nice work." (for a past day: "All done that day.")
- **Missed twice**: a "Missed a couple of times. Make it easier?" disclosure appears on that task, closed. Opening it shows "Pause this task". Opening the edit form is part of the same disclosure.
- **Past day chosen**: the row can still be ticked or counted. Its text shows "Done" or "Not logged" instead of streak wording.
- **Save fails**: the alert "Not saved yet. Could not save your schedule. Check your connection." with "Try again". The screen keeps what the person changed.
- **Add with a full list**: at 50 tasks, Quick add does nothing when submitted, and the text "Limit of 50 tasks reached. Archive one under Manage." is shown.

## Page spec: Daily Schedule (list)

### Identity

- Route: `/tasks/daily-schedule`
- Source: `webui/src/app/(authenticated)/tasks/daily-schedule/page.tsx`, with `webui/src/features/tools/daily-schedule/components/HabitTrackerPage.tsx`.
- Route group: `(authenticated)`. Real URL without it: `/tasks/daily-schedule`.
- Component type: server page. Client parts: the tabs and all children.
- Page title: "Daily Schedule | Tasks" (metadata). On-page title: "Daily Schedule".
- Metadata description: "Your recurring tasks at the times you choose, with streaks and completion rates."

### Purpose

Plan the day's recurring tasks once, tick them off as they happen, and see the pattern over time.

### Layout regions

1. Save error alert (only when a save failed).
2. Title block: icon, heading and description.
3. Tab row with the save status on the right.
4. Active tab content:
   - Today: the headline and day picker, "Up next" card, the task list, and Quick add beside it on wide screens.
   - Dashboard: summary cards, then the trend and weekday charts side by side, then the heatmap, then "Per task".
   - Manage: "Add a task" button, then Active, then Archived.

### On-screen text

Sources: `webui/src/features/tools/daily-schedule/components/*.tsx`; `.../lib/starters.ts`; `.../lib/habits.ts`; `webui/src/app/(authenticated)/tasks/daily-schedule/page.tsx`; `.../[id]/page.tsx`.

- Heading: "Daily Schedule". Description: "Your recurring tasks in time order. The list starts fresh at midnight, and missed tasks are not carried over."
- Tabs: "Today", "Dashboard", "Manage".
- Save status: "Saving…", then "Saved" for about two seconds.
- Loading: "Loading your schedule…" (Today), "Loading metrics…" (Dashboard).
- Save error: "Not saved yet. " followed by the message, and the button "Try again". Message: "Could not save your schedule. Check your connection."
- Today headline: "Nothing due. Enjoy the rest." / "N of M done. Every one counts." / "All done for today. Nice work." / "All done that day.". A line below: "Tap a task when you have done it." or "Did some of these? Tap to fill them in."
- Day picker label: "Choose a day to log". Day labels: "Today" for today, or the full weekday, day and month for other days. Suffix ", all done" or ", partly done".
- Next-up card: "Up next" or "Still open". Action label: "Log N unit" or "Mark done". Time: the time, or "Any time".
- Row: "Up next" or "Still open" tag. Time: the time or "Any time". Done text: "Done" or "Not logged" (detail). Fresh-start line: "Fresh start · your best is N days" or "Today can be day one". Row label: "{name}, {time}, up next (or still open): done, tap to undo / tap to mark done". Counter labels: "Remove one from {name}", "Add one to {name}", progress label "{name} progress".
- Helper: "Missed a couple of times. Make it easier?" Text: "Make it smaller, move the time, or pause it. All three are fine. You can restore a paused task under Manage." Button: "Pause this task".
- Starter area: "Plan your day once, repeat it". Line: "Add what you do each day and when. The list starts fresh at midnight, and missed tasks are not carried over. Tap an example to begin:". Starters: "Drink water" (8 glasses), "Read 10 pages", "Brush teeth" (2 times), "Stretch for 5 minutes", "Exercise" (3 days a week, 07:00).
- Quick add: heading "Add a task". Form label "Add a task". Field "Task name" with placeholder "e.g. Call Mum". Field "Time" with the hint "Leave the time empty for any time of day.". Errors: "Give the task a name first.", and at the limit "Limit of 50 tasks reached. Archive one under Manage.".
- Manage: heading "Active", empty "No active tasks. Add one above, for example “Drink water” or “Read 10 pages”.". Heading "Archived", text "Archived tasks keep their history and are hidden from Today and new metrics.". Add button: "Add a task", at limit "Limit of 50 tasks reached".
- Manage row tracking: "Yes / no" or "Target N unit". Row labels: "Edit {name}", "Archive {name}" or "Restore {name}", "Delete {name}". Archive notice: "Archived {name}. Its history is kept." with "Undo".
- Delete confirm: title "Delete {name}?" Text "Its streaks and history will be removed. Archiving keeps them instead." Buttons "Cancel", "Delete".
- Form (add or edit): labels "Task name" (placeholder "e.g. Drink water"), "Time" (hint "Leave empty to do it at any time of day."), "How often" with "Every day", "Specific days", "Times a week"; weekday buttons (names from Sunday to Saturday); "Days per week"; "Any days, Monday to Sunday."; "How to track" with "Yes / no", "Count to a target"; "Daily target"; "Unit (optional)" (placeholder "e.g. glasses, pages"). Summary "Make it easier to keep (optional)" containing: "After I…" (placeholder "e.g. finish breakfast"), "Two-minute version that still counts" (placeholder "e.g. read one page"), "Why this matters to me" (placeholder "e.g. I sleep better"). Link: "Want a reminder? " + "Add one in Reminders" + " (save this task first)." Colour legend "Colour". Submit "Add task" or "Save changes". Errors: "Give the task a name.", "Pick at least one day.", "Target must be at least 1.".
- Detail page: back link "Daily Schedule". Cards: "Current streak", "Longest streak", "Total ticks" (yes/no) or "Total" with the unit, or "Total logged". Units read "day" or "week" for per-week tasks. Chart labels "Done (1 = yes)" or "Logged" with the unit. Heading "Year at a glance". Section label "Today". Missing task: "This task no longer exists.". Loading: "Loading…".
- Dashboard: cards "Average done", "All-done day streak", "Longest day streak", "Perfect days (30)", "Best task streak", "Best weekday". Section headings "Last N days" (trend), "By weekday (last 90 days)", "Year at a glance". Note: "Darker squares mean more of that day's tasks were done. Weekly tasks are not included here." Heading "Per task".

### States

- **Empty (no tasks)**: the starter card on Today; "No active tasks…" on Manage; "Nothing due. Enjoy the rest." headline for a day with nothing due.
- **Loading**: "Loading your schedule…" and "Loading metrics…" before the browser clock is ready; "Loading…" on the detail page.
- **Error while saving**: the alert and "Try again". The screen keeps the change.
- **Error while loading**: a failed read of the stored document is not shown as an empty list. The error page of the route handles it (not read).
- **Success**: "Saved" for about two seconds after each save.
- **Not found (detail)**: the route's not-found page. The detail view also shows "This task no longer exists." when a deleted task is still open.

### Actions

- **Tick a yes/no task**: marks done for today (or the chosen day). Tap again to undo.
- **+ / − on a counted task**: changes the amount for the day. − is disabled at zero. A task is done when the amount reaches its target.
- **Choose a day**: switches the Today tab to that day (the last seven days).
- **Starter example**: adds that task as set in the starter list. It can be edited or deleted like any task.
- **Quick add**: adds a task with a name and optional time. Other settings come from `quickDefaults` in `QuickAdd.tsx`; the answer to "Added …" is shown in the status line.
- **Pause this task** (helper): archives the task.
- **Edit** (Manage row): opens the form in place. **Save changes** saves.
- **Archive / Restore**: moves a task to or from the Archived list. An archive offers Undo.
- **Delete**: asks first with the name, then removes the task and its history. The completion entries already logged in the activity log are kept.
- **Add a task** (Manage): opens the form; **Add task** saves.

### Data on this page

See `data.md`: the task list, completions and amounts.
