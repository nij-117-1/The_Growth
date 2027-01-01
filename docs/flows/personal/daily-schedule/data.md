# Daily Schedule: data

## Stored records

### 1. Task document (`tools-habit-tracker`)

- Storage: one per-user JSON file, namespace `tools-habit-tracker`, in the user-data folder under `DATA_DIR`. The name is kept from an earlier version so that existing data still loads.
- Owner key: the username from the session on the server.
- Written by: the save action, which receives the whole document from the browser on each change.
- Read by: the list page, the detail page and the dashboard.
- Write frequency: each tick, amount change, and task edit. Each write replaces the whole document.
- Limits: 50 tasks (`MAX_HABITS`). Names up to 80 characters; units up to 20; notes up to 120; targets up to 100,000.

The document has three parts (from `HabitData` in `webui/src/features/tools/daily-schedule/types.ts`):

- `habits`: the list of tasks.
- `completions`: a map from a day (YYYY-MM-DD) to the ids of yes/no tasks ticked that day.
- `amounts`: a map from a day to a map from task id to the amount logged for a counted task.

Fields of one task (`Habit`):

- `id`: text, up to 64 characters. Required. Set by the app.
- `name`: text, up to 80 characters. Required. Set by the person.
- `createdAt`: date-time text. Set by the app. Used to judge missed days from the day it was created.
- `frequency`: one of `daily` (every day), `weekdays` (chosen days), `perWeek` (days a week). Required. Set by the person. Default `daily`.
- `weekdays`: a list of whole numbers 0 (Sunday) to 6 (Saturday). Used when the frequency is `weekdays`. If empty in that case, every day is used.
- `timesPerWeek`: whole number 1 to 7. Used when the frequency is `perWeek`. Default 3.
- `target`: whole number 1 to 100,000, or empty. Empty means a yes/no task. Set by the person.
- `unit`: text, up to 20 characters. Optional. Set by the person. Shown next to counted amounts.
- `color`: one of `orange`, `blue`, `green`, `violet`, `rose`, `amber`. Default `orange`. Set by the person.
- `time`: time text as HH:MM (24 hour), or empty for any time. Set by the person.
- `cue`: text, up to 120 characters. Optional, the "After I…" note. Set by the person.
- `tiny`: text, up to 120 characters. Optional, the two-minute version. Set by the person.
- `why`: text, up to 120 characters. Optional, the reason. Set by the person.
- `archivedAt`: date-time text, or empty. Set by the app when archived; empty when active.

Example (made-up values, labelled "Example"):

```
Example:
{
  "habits": [
    {
      "id": "h3x9q2",
      "name": "Drink water",
      "createdAt": "2026-01-02T07:00:00.000Z",
      "frequency": "daily",
      "weekdays": [],
      "timesPerWeek": 3,
      "target": 8,
      "unit": "glasses",
      "color": "blue",
      "time": null,
      "archivedAt": null
    }
  ],
  "completions": {
    "2026-01-10": ["h3x9q2"]
  },
  "amounts": {
    "2026-01-11": { "h3x9q2": 5 }
  }
}
```

Malformed items are dropped when the document is read. Completions and amounts that point to a missing task are dropped too.

### 2. Activity log entries (shared)

- Written by: the save action, for each day a task becomes done. Key `habit:<task id>:<day>`, label "Habit", area "discipline", source "habits". When a done day is undone, its entry is removed, unless the task itself was deleted (its earned entries are kept).

## Computed values (not stored)

- Streaks, completion rates, weekday averages and the all-done days are computed from the document each time (`metrics.ts`). "Perfect days (30)" is computed in `metrics.ts`; its exact rule was not traced line by line.
- The "Missed a couple of times" helper is computed from the last two due days, excluding today. Weekly tasks never show it.

## Lifecycle

- **Created**: by Quick add, a starter example, or the add form.
- **Changed**: by edit, tick, amount, archive and restore. Each change saves the whole document.
- **Archived**: kept with its history; hidden from Today and new metrics.
- **Deleted**: removed with its completions and amounts. Its activity entries already logged remain in the activity log.
- **Exported**: not checked.
- **Old records**: the document has no size trim other than the 50-task limit. Completions are kept per day without a cut-off in the read code.

## Links to other apps' data

- **Activity log**: see above.
- **Tasks**: separate store. Not merged with the Tasks list (see `../tasks/data.md`).
- **Reminders**: a task may point to the Reminders tool by a link only. No reminder data is stored here.
