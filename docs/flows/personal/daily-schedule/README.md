# Daily Schedule

## Summary

Daily Schedule is a list of recurring tasks that a person does at set times each day. The Today tab shows the day's tasks in time order, with one "Up next" card. A person taps a task when it is done, or logs an amount for a counted task such as "8 glasses". The Dashboard tab shows streaks, completion rates and charts. The Manage tab adds, edits, pauses (archives) and deletes tasks. The list starts fresh at midnight, and missed tasks are not carried over. Their history stays in the Dashboard.

Terms used here:

- **Task** (in this app, a habit): a recurring item with a name, a time of day or "Any time", how often it is due, and how it is tracked.
- **Yes / no task**: ticked or not ticked for a day.
- **Counted task**: a target number for a day, such as 8, with an optional unit such as "glasses".
- **Frequency**: "Every day", "Specific days" (chosen weekdays), or "Times a week" (a number of days per Monday-to-Sunday week).
- **Archived (paused)**: a task that keeps its history but leaves Today and new metrics. It can be restored from Manage.
- **Streak**: consecutive days (or weeks, for weekly tasks) on which a task was done.

## Where it is reached

- Tasks area, "Tools" group of the Tasks sidebar, as **Daily Schedule** (`/tasks/daily-schedule`). The sidebar is defined in `webui/src/features/navigation/lib/nav-index.ts`.
- Personal category, "Start here", as **Daily Schedule** (`/tasks/daily-schedule`). Board: `webui/src/features/navigation/lib/app-categories.ts`.
- Other links to it: the Growth overview, the Today page's "Habits" item, and the page catalogue (`webui/src/features/pages/data/pages.ts`) all point here.
- URLs: `/tasks/daily-schedule` (the three tabs) and `/tasks/daily-schedule/<task id>` (one task's detail).
- Redirects from old addresses: `/tools/habit-tracker` redirects to `/tasks/daily-schedule`. `/habits` redirects to `/tasks/daily-schedule`. `/habits/<id>` redirects to `/tasks/daily-schedule/<id>`.

## Sub-apps, tabs, and modes

- **Today** tab: the day's tasks in time order, the "Next up" card, Quick add, the day picker for the last seven days, and the all-done line.
- **Dashboard** tab: summary cards, a 30-day trend, a weekday chart, a year heatmap, and a per-task list. Each per-task item links to that task's detail page.
- **Manage** tab: Add a task, the Active list, and the Archived list.
- **Task detail** (`/tasks/daily-schedule/<id>`): one task's streaks, totals, a 60-day chart, a year heatmap, and today's log. It has a link back to the list.
- Tabs share one data document and one save path.

## Access

- The list page is in the `(authenticated)` route group, under the Tasks layout (`webui/src/app/(authenticated)/tasks/layout.tsx`).
- The server page calls `validateIdentity()` and reads the person's data. The detail page does the same and calls `notFound()` when the task id is not in the stored list.
- The save action gets the owner from the session, never from the browser.

## Exits and outcomes

- The Today tab's checks are saved at once; a failed save keeps the screen and shows a retry.
- A deleted task's history is removed with it; an archived task's history is kept.
- Leaving a detail page returns to the list through "Daily Schedule".

## Open questions

- The app stores the whole task document on each save. Two open tabs can overwrite each other's most recent change (last save wins). Not fixed in code.
- "Today" is the browser's local day. The Body area uses the device day instead. The two are not the same rule (see `architecture.md`).
- Not run in a browser. Layout at phone and desktop widths was read from code only.

## Index

- [architecture.md](architecture.md)
- [flow.md](flow.md)
- [design.md](design.md)
- [data.md](data.md)
- [requirements.md](requirements.md)
