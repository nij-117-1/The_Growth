# Daily session: data

This page stores nothing. It reads three things for the signed-in account.

## Records read

### 1. Practice log (read)

- Name: practice log, namespace `gym.practice`.
- Storage: the user-data folder under the app data folder (`DATA_DIR`, with `USER_DATA_DIR` able to change the folder), file `gym.practice.json` in a folder for the account.
- Owner key: the signed-in username.
- Read once per page load. The log keeps at most the newest 5000 entries (`LOG_LIMIT` in `features/gym/practice/lib/log.ts`).

Fields read for each entry:

- `at`: text, an ISO time.
- `kind`: one of `think`, `memory`, `check`, `studio`. This page uses `memory`, `think`, and `check`.
- `activity`: text, up to 40 characters. For `think` entries, the question kind or `set:<drill>` (written by Think drills). For `memory` entries, the activity name the memory apps write. The memory apps were not read for this page, so the exact names are not listed here.
- `correct` and `total`: integers. Used to show "You recalled {c} of {t} today." and "{c} of {t} thinking answers right today.".
- `ms`: integer or null. Not shown on this page.

### 2. Due counts (read)

- Name: the number of memory question sets and memory questions due now.
- Storage: read from the memory apps' own stores. Not described in this folder.
- Owner key: the signed-in username. Scoped to the active master subject.
- Read once per page load. If the read fails, the count is shown as unknown.
- Shape: two whole numbers, `sets` (revision sets due now) and `questions` (memory questions due now).

## How the page builds its view (not stored)

- **Day marks**: for each of the last 14 calendar days, a level from 0 to 2:
  - 0: no entry on that day.
  - 1: some entry on that day.
  - 2: a memory entry and a finished thinking set (`set:` entry) on the same day.
- **Days practised**: the number of days with a level above 0.
- **Today's steps**: done when the day's entries include the step's kind (memory, or a `set:` think entry), or when nothing is due (review).
- **Check-in due**: true when no `check` entry is within the last 30 days.
- **Days since the last check-in**: whole days between the last `check` entry and today, or not shown when there is none.

## Example

Example (made-up values, read only):

```
gym.practice.json (three entries, made-up)
  { at: "2027-01-01T08:10:00.000Z", kind: "memory", activity: "words", correct: 6, total: 8, ms: null }
  { at: "2027-01-01T08:25:00.000Z", kind: "think", activity: "sequence", correct: 1, total: 1, ms: 5200 }
  { at: "2027-01-01T08:40:00.000Z", kind: "think", activity: "set:daily", correct: 0, total: 0, ms: null }
```

With these entries, the page reads: memory done ("Done. You recalled 6 of 8 today."), thinking done ("Done. 1 of 1 thinking answers right today."), and the day mark for today at level 2.

## Lifecycle

- This page does not create, change, or delete any record.
- The records it reads are written by the apps it links to. See those folders for their lifecycle.
- Export: none on this page.

## Links to other apps' data

- The practice log is written by the Think drills, Maths track, Codebreaker, Signal Desk, and the memory apps.
- The due counts are written by the memory apps (questions and revision sets).
- The `check` entries are read here, but the app that writes them was not read for this page.
