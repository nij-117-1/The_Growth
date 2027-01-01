# Brain check-in: data

## Stored records

**1. Check-in history**
- Name: Brain check-in results.
- Storage: user-data namespace `gym.check` (file `gym.check.json` in the user's folder under the app data folder).
- Owner key: the signed-in username from `validateIdentity()`.
- Write frequency: once per finished run (and when history is deleted). The history is read each time the page loads.
- Limit: 500 results kept; the oldest are dropped. Results are sorted oldest first.

Fields of one result:

- **id** (text, required, lower-case letters, digits and hyphens, 8 to 64 characters): the run id, made in the browser. A repeated id adds nothing.
- **at** (text, required, ISO time): set on the server when saved.
- **words** (object or empty): **correct** (whole number, 0 to the total) and **total** (whole number, 0 to 12). Empty when skipped.
- **span** (whole number, 0 to 12, or empty): the longest digit run typed correctly. Empty when skipped.
- **speed** (object or empty): **correct** and **total** (0 to 300). "Total" is the number of items attempted. Empty when skipped.
- **reasoning** (object or empty): **correct** and **total** (0 to 6). Empty when skipped.

Who sets each field: the person (by answering), then the server (`at`) and the check-in rules (which items are shown).

**2. Practice log line (Mind Gym store)**
- Name: practice log entry written on save.
- Storage: user-data namespace `gym.practice` (file `gym.practice.json`). The log holds up to 5,000 entries.
- Owner key: the signed-in username.
- Fields written by this page: **kind** = `check`, **activity** = `check`, **correct** = 0, **total** = 0, **ms** = empty, **at** (server time). The values are fixed by the save action, so the numbers here are not scores.

**3. Activity entry (Activity log store)**
- Name: one activity entry per saved run.
- Storage: user-data namespace `activity-log`.
- Fields: **key** = `gym:check:<run id>`, **source** = `gym`, **area** = `mind`, **proof** = `measured`, **label** = "Brain check-in", **day** and **at** set by the server.

## Example

Example (made-up values):

```text
gym.check result
  id:        "k3m9p2x7-a1b2c3d4"
  at:        "2026-12-01T09:15:00.000Z"
  words:     { correct: 7, total: 12 }
  span:      6
  speed:     { correct: 42, total: 47 }
  reasoning: { correct: 4, total: 6 }
```

## Lifecycle

- **Created**: when a run finishes and is saved.
- **Changed**: never edited. A new run adds a new result.
- **Deleted**: all results are removed by **Delete history** (confirmed). The practice and activity entries are not removed by this action.
- **Exported**: no export on this page.
- **Old records**: kept up to the 500 limit; older results are dropped when the limit is passed. Results with a bad date or an out-of-range value are skipped on read.

## Links to other apps' data

- Writes one entry to the [Activity log](../activity-log/data.md).
- Writes one line to the Mind Gym practice log; that log is also read by other Mind Gym pages.
