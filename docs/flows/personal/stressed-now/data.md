# Stressed now: data

## Stored records

This page stores no worries, sorts, picks or breathing sessions. Everything the person types stays in the browser until the page is left.

### Activity log entry (shared store)

- Storage: the shared activity-log store, per user. Not a file of this app.
- Owner key: the username from `validateIdentity()` on the server.
- Written by: the server action `recordDrillAction("stress")`, once each time a worry is picked from the state where nothing is picked. Choosing a different one clears the pick, so the next pick records again.
- Key: `drill:stress:<random id>`. Each record is new, so repeated picks add repeated entries.
- Label: "Stress sort". It is a neutral name, never the person's words.
- Source day: the day of the save, from the server clock.

Fields of one entry (from `recordActivity` as called in `webui/src/features/gym/feel/actions/inner.ts`):

- `key`: text, as above.
- `day`: calendar day, YYYY-MM-DD.
- `at`: time stamp in ISO form.
- `source`: "gym".
- `area`: "discipline".
- `proof`: "self".
- `label`: "Stress sort".

Example (made-up values, labelled "Example"):

```
Example:
{
  "key": "drill:stress:3f9a",
  "day": "2026-01-10",
  "at": "2026-01-10T14:05:00.000Z",
  "source": "gym",
  "area": "discipline",
  "proof": "self",
  "label": "Stress sort"
}
```

## What is not stored

- The text of each worry.
- Which sort each worry got.
- Which worry was picked.
- The breathing timer's progress.

## Lifecycle

- **Created**: the drill entry is added on the first pick from the no-pick state.
- **Changed**: never. Entries are not edited.
- **Deleted**: an activity entry is removed by the activity log's own delete, not by this page.
- **Exported**: not checked for this app.
- **Old records**: kept by the activity log. Retention of the activity log was not confirmed here.

## Links to other apps' data

- The activity log, shared with Feel and the other apps. See `../feel/data.md` for the other Feel entries.
