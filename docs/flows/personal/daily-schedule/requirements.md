# Daily Schedule: requirements

Status key: Built, Partial, Not built, Unknown.

## Functional

- **DAILYSCHED-FR-01**: The person can add a recurring task with a name, an optional time, a frequency, a tracking type and optional notes.
  - Status: Built.
  - Acceptance: the form shows "Task name", "Time", "How often", "How to track"; "Add task" saves a new task.
  - Source: `webui/src/features/tools/daily-schedule/components/HabitForm.tsx`, `lib/habits.ts`.
- **DAILYSCHED-FR-02**: Today lists the day's tasks in time order, with "Any time" tasks last.
  - Status: Built.
  - Acceptance: a 07:00 task appears before a 21:30 task, and "Any time" after both.
  - Source: `lib/habits.ts` (`sortByTime`), `components/TodayView.tsx`.
- **DAILYSCHED-FR-03**: A yes/no task is ticked and unticked for the day.
  - Status: Built.
  - Acceptance: a tick adds the task to that day's completions; a second tap removes it.
  - Source: `lib/habits.ts` (`toggleCompletion`), `components/HabitRow.tsx`.
- **DAILYSCHED-FR-04**: A counted task takes an amount, and is done at its target.
  - Status: Built.
  - Acceptance: with target 8, an amount of 8 shows the task done; − is disabled at zero.
  - Source: `lib/habits.ts` (`setAmount`, `isDone`), `HabitRow.tsx`.
- **DAILYSCHED-FR-05**: The "Up next" card shows the next open task.
  - Status: Built.
  - Acceptance: with one open task, the card names it with its time or "Any time".
  - Source: `components/NextUp.tsx`, `lib/next-task.ts`.
- **DAILYSCHED-FR-06**: The list starts fresh each day; past days are kept and can be viewed.
  - Status: Built.
  - Acceptance: a new day has no ticks; the day picker shows the last seven days.
  - Source: `TodayView.tsx`, `hooks/useToday.ts`, `lib/habits.ts` (day-keyed completions).
- **DAILYSCHED-FR-07**: Archive and restore keep history; archived tasks leave Today and new metrics.
  - Status: Built.
  - Acceptance: archiving shows "Archived {name}. Its history is kept." with Undo; the task moves to Archived.
  - Source: `components/ManageView.tsx`, `hooks/useHabitStore.ts` (`setArchived`).
- **DAILYSCHED-FR-08**: Delete asks first and removes the task and its history.
  - Status: Built.
  - Acceptance: the confirm says "Its streaks and history will be removed. Archiving keeps them instead."
  - Source: `ManageView.tsx` (`DeleteHabit`), `lib/habits.ts` (`removeHabit`).
- **DAILYSCHED-FR-09**: The Dashboard shows streaks, completion rates, a trend, weekday averages, a year heatmap and a per-task list.
  - Status: Built.
  - Acceptance: the cards "Average done", "All-done day streak", "Best task streak", "Best weekday" appear; the charts have text summaries.
  - Source: `components/InsightsView.tsx`, `lib/metrics.ts`.
- **DAILYSCHED-FR-10**: A failed save shows "Not saved yet." with "Try again", and keeps the change on screen.
  - Status: Built.
  - Acceptance: with the server unreachable, the alert appears.
  - Source: `components/SaveError.tsx`, `hooks/useHabitStore.ts`.
- **DAILYSCHED-FR-11**: A completed task-day is logged to the activity log.
  - Status: Built.
  - Acceptance: a tick adds one activity entry labelled "Habit"; an untick removes it.
  - Source: `actions.ts` (`logHabits`).
- **DAILYSCHED-FR-12**: The list is limited to 50 tasks.
  - Status: Built.
  - Acceptance: at 50, Quick add and Add a task show "Limit of 50 tasks reached".
  - Source: `lib/habits.ts` (`MAX_HABITS`), `QuickAdd.tsx`, `ManageView.tsx`.
- **DAILYSCHED-FR-13**: Old links redirect to this page.
  - Status: Built.
  - Acceptance: `/tools/habit-tracker` and `/habits` land on `/tasks/daily-schedule`.
  - Source: `webui/src/app/(authenticated)/tools/habit-tracker/page.tsx`, `.../habits/page.tsx`.
- **DAILYSCHED-FR-14**: No model is called.
  - Status: Built.
  - Source: folder search: no model import.

## Non-functional

- **DAILYSCHED-NFR-01 (accessibility)**: labelled tick and stepper buttons; polite save status; text summaries for charts.
  - Status: Built in code. Not run with a screen reader.
- **DAILYSCHED-NFR-02 (consistency)**: two tabs can overwrite each other's latest change, because each save sends the whole document.
  - Status: Partial. The server lock prevents torn files, but the last save wins.
  - Source: `actions.ts` (`saveHabitDataAction`), `hooks/useHabitStore.ts`.
- **DAILYSCHED-NFR-03 (time zone)**: "today" is the browser's local day, not the device day used by Body.
  - Status: Built as coded. The difference is not explained to the person.
  - Source: `hooks/useToday.ts`.

## Open questions

- Whole-document saves and the last-write-wins risk (DAILYSCHED-NFR-02).
- History retention: no cut-off found for completions per day.
- Layout at phone and desktop widths was not run.
