# Daily Schedule: architecture

## Parts

- **List page** (`webui/src/app/(authenticated)/tasks/daily-schedule/page.tsx`): a server page. Checks the person, reads the stored document, normalises it, and renders `HabitTrackerPage`.
- **Detail page** (`webui/src/app/(authenticated)/tasks/daily-schedule/[id]/page.tsx`): a server page. Finds the task by id; calls `notFound()` when it is missing.
- **HabitTrackerPage** (`webui/src/features/tools/daily-schedule/components/HabitTrackerPage.tsx`, browser): the three tabs, the save status, and the shared store.
- **TodayView** (`.../components/TodayView.tsx`): the day picker, the headline, the list in time order, and the starter examples when there are no tasks.
- **NextUp** (`.../components/NextUp.tsx`): the "Up next" card for the first open task.
- **HabitRow** (`.../components/HabitRow.tsx`): one task on Today, with a tick (yes/no) or a stepper and progress bar (counted), the time, and the "Missed a couple of times" helper.
- **QuickAdd** (`.../components/QuickAdd.tsx`): name and optional time, beside the list on wide screens.
- **ManageView** and **HabitForm** (`.../components/ManageView.tsx`, `HabitForm.tsx`): the add and edit form, the Active and Archived lists, archive, restore and delete.
- **HabitDetail** (`.../components/HabitDetail.tsx`): the detail view, with streak and total cards and two charts.
- **InsightsView** and **charts** (`.../components/InsightsView.tsx`, `charts/`): the Dashboard cards, the trend and weekday charts, the heatmap and the per-task list.
- **SaveError** (`.../components/SaveError.tsx`): the alert with "Try again".
- **useHabitStore** (`.../hooks/useHabitStore.ts`): the client store. Holds the whole document, sends it to the server on each change, shows the save state, and offers a retry.
- **useToday** (`.../hooks/useToday.ts`): the browser's local day and time, refreshed every 15 seconds and on return to the tab.
- **habits.ts** (`.../lib/habits.ts`, pure): normalising stored data, frequency rules, ticks, amounts, archive, removal and descriptions.
- **metrics.ts** and **dates.ts** (`.../lib/`, pure): streaks, rates, weekday averages and day ranges.
- **next-task.ts** and **starters.ts** (`.../lib/`): the "Up next" rule and the five starter examples.
- **actions.ts** (`.../actions.ts`, server action): saves the whole document and records completed days in the activity log.
- **types.ts** (`.../types.ts`): the habit, completion, amount and document types.

## Server and browser split

- The server builds the first page from the stored document, so the list is ready on load.
- Today's date and time come from the browser (`useNow`). On the server and the first render the day is not yet known, so the list waits for the browser before showing "today". This keeps the server and browser markup the same.
- Every change updates the browser copy at once, then sends the whole document to the server. The server normalises it, saves it under the file lock, and records completed days in the activity log.
- Why it matters: the person sees changes immediately; a failed save is shown and can be retried.

## Request path

```
List page → validateIdentity → readUserData (tools-habit-tracker) → normalizeHabitData → HabitTrackerPage
Tick or amount change → store updates at once → saveHabitDataAction(whole document) → validateIdentity → normalizeHabitData → updateUserData → logHabits → revalidatePath → result
Detail page → validateIdentity → readUserData → normalizeHabitData → find id (notFound if missing) → HabitDetail
```

## Connections to other apps

- **Tasks area**: the page sits under the Tasks layout and sidebar (`../tasks/README.md`).
- **Activity log**: each newly completed task-day adds one entry labelled "Habit"; an untick removes it. Removing a task keeps the entries it already earned.
- **Growth overview and Today**: link to this page. Their data reads were not traced.
- **Reminders**: the form's hint links to `/tasks/reminders`. Reminders are not stored here.

## AI and external calls

- No model call. The daily-schedule folder does not import the model client.
- No outside service is called. Charts draw in the browser from the stored data.
- Personal data: task names, times, targets and completion history. The task note fields ("After I…", the two-minute version, "Why this matters to me") are personal text. **eu-compliance-review applies** (retention and deletion of the history).
