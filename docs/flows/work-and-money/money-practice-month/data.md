# Money Practice Month: data

## Stored records

### The activity entry (the only saved item)

- **Name in code**: the activity log, namespace `activity-log` (`webui/src/features/activity-log/lib/store.ts`).
- **Storage**: `user-data/{username}/activity-log.json` under the app data folder (`DATA_DIR`, or `USER_DATA_DIR` when set).
- **Owner key**: the signed-in username. Never taken from the browser.
- **Write frequency**: at most one write per finished month. Only when all five steps are complete.
- **Key**: `money-practice:{day}`, where the day is today's date as the app sees it. Entries with the same key replace each other, so a second finished month on the same day does not add a second entry.
- **Fields written** (the activity entry, as the app sends it):
  - `key`: the text above.
  - `day`: the date in the form YYYY-MM-DD.
  - `at`: empty (no time of day).
  - `source`: "tools".
  - `area`: "life".
  - `proof`: "session".
  - `label`: "Practice money month".
- The activity store adds the active master subject to the entry when it is written.

### Example entry (made-up values)

```json
{
  "key": "money-practice:2026-03-04",
  "day": "2026-03-04",
  "at": null,
  "source": "tools",
  "area": "life",
  "proof": "session",
  "label": "Practice money month",
  "masterSubjectId": "example-subject"
}
```

### What is not stored

- The choices, the balances, the statement and the month itself are not saved. They exist only in the page while it is open. A reload starts a new month.
- No name, no contact and no amounts from the person are stored. The amounts belong to the invented person.

### The fixed month

The starting figures and the five steps are in `webui/src/features/money/lib/practice.ts`:

- Starting figures: pay 2,000; bills 1,300; savings 100; card 400. The card is charged 2 percent at the end of the month.
- The step list, the choices and their money effects are fixed in code.

## Lifecycle

- **Created**: the first finished month on a day writes the entry.
- **Changed**: a second finished month on the same day replaces the entry's content with the same key.
- **Deleted**: removed with the activity log's own delete actions (see the activity log app). This app does not delete its entry.
- **Exported**: not offered by this app.
- **Old records**: entries are kept in the activity log until removed by the person through the activity log.
