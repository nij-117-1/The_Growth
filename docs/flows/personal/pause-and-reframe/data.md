# Pause and Reframe: data

## Stored records

### Calm moments from this page (`gym.feel.inner`, list `moments`)

- Storage: per-user JSON file, namespace `gym.feel.inner`, in the user-data folder under `DATA_DIR`.
- Owner key: the username from `validateIdentity()`.
- Written by: `saveMomentAction` from the change choice at the end of a pause.
- Read by: this page (`pauseHistory` keeps only entries with action `breathe` and no feeling family) and the Feel front page.
- Write frequency: once per finished and saved pause.
- Cap: 500 moments in the whole list; the newest are kept first.

Fields of one record (from `momentSchema` in `webui/src/features/gym/feel/lib/calm.ts`):

- `family`: empty (null) for a pause from this page. Set by the app.
- `action`: text; `breathe` for a pause from this page. Set by the app.
- `change`: one of `better`, `same`, `worse`. Required. Set by the person.
- `before`: whole number 1 to 5, or empty. Optional. Set by the person. The words are Very mild, Mild, Medium, Strong, Very strong.
- `after`: whole number 1 to 5, or empty. Optional. Set by the person.
- `id`: text. Set by the app.
- `createdAt`: date-time text. Set by the app.

Example (made-up values, labelled "Example"):

```
Example:
{
  "family": null,
  "action": "breathe",
  "change": "better",
  "before": 4,
  "after": 2,
  "id": "p4q5r6",
  "createdAt": "2026-01-12T16:40:00.000Z"
}
```

### Activity log entry (shared)

- Storage: the shared activity-log store.
- Written by: `saveMomentAction`, with the label "Two-minute calm" and the key `moments:<id>`.
- Never contains what the person chose beyond the neutral label.

## Record shown on the page (computed)

- **Total**: the number of pauses from this page.
- **Better**: how many of them have the change `better`.
- **Entries**: the newest three, with date, change and strengths.
- The summary line for each entry reads, for example, "Strong to Mild, better". If a strength was not given, that part is left out; if neither strength was given, only the change word shows. If only the "after" strength was given, the line reads "Now …". If only the "before" strength was given, it reads "Started …".

## Lifecycle

- **Created**: when the person chooses a change after a pause.
- **Changed**: not on this page.
- **Deleted**: by the Feel record's own delete actions (`deleteInnerAction`), not from this page.
- **Exported**: not checked.
- **Old records**: the list keeps at most 500 moments; older items fall off when the cap is reached.

## Links to other apps' data

- The same `moments` list holds the matched actions from the Feel front page. The record on this page counts only the pauses from this page.
- See `../feel/data.md` for the full list.
