# Feel: data

Feel's front page reads the records below. Its matched action writes a calm moment. Each record lives in the account's data folder, in a JSON file named after its storage key. The app data folder is set by `DATA_DIR`. The owner key is the signed-in username, taken from the session on the server.

## Stored records

### 1. Check-ins (`gym.feel.checkins`)

- Storage: per-user JSON file, namespace `gym.feel.checkins`, in the user-data folder.
- Owner key: the username from `validateIdentity()`.
- Written by: the check-in page (see `../emotion-check-in/README.md`). Feel reads it.
- Write frequency: one per save on the check-in page. Capped at 500 (`MAX_CHECK_INS` in `checkins.ts`).

Fields (from `checkInSchema` in `types.ts`):

- `family`: text, one of `happy`, `sad`, `angry`, `afraid`, `ashamed`, `calm`, `unsure`. Required. Set by the person.
- `feeling`: text, up to 40 characters, must be a word listed for the chosen family. Required. Set by the person.
- `intensity`: whole number, 1 to 5. Required. Set by the person. Labels: Very mild, Mild, Medium, Strong, Very strong.
- `trigger`: text, up to 1000 characters after trimming. Set by the person. Optional in the schema (may be empty).
- `need`: text, up to 200 characters after trimming. Set by the person. May be empty.
- `id`: text. Required. Set by the app.
- `createdAt`: date-time text. Required. Set by the app.

Example (made-up values, labelled "Example"):

```
Example:
{
  "family": "afraid",
  "feeling": "Nervous",
  "intensity": 3,
  "trigger": "A meeting in the afternoon",
  "need": "Clarity",
  "id": "a1b2c3",
  "createdAt": "2026-01-10T09:12:00.000Z"
}
```

### 2. Calm moments and other inner records (`gym.feel.inner`)

- Storage: per-user JSON file, namespace `gym.feel.inner`.
- Owner key: as above.
- Written by: the matched action (Feel front page), and the Pause and Reframe page. Read by Feel and by the pause page.
- Holds four lists: `moments`, `ratings`, `notes`, `bounces`. Feel reads `moments` only. Other lists belong to other apps.

Fields of one `moments` item (from `momentSchema` in `calm.ts`):

- `family`: one of the feeling family ids, or empty (null) for the Pause and Reframe page.
- `action`: one of `breathe`, `ground`, `unhook`, `wait`, `kind`, `reach`, `savour`.
- `change`: one of `better`, `same`, `worse`.
- `before`: whole number 1 to 5, or empty. The strength before.
- `after`: whole number 1 to 5, or empty. The strength after.
- `id`: text. Set by the app.
- `createdAt`: date-time text. Set by the app.

Capped at 500 moments; the newest are kept first.

Example (made-up values, labelled "Example"):

```
Example:
{
  "family": "afraid",
  "action": "breathe",
  "change": "better",
  "before": 4,
  "after": 2,
  "id": "m7n8p9",
  "createdAt": "2026-01-10T09:20:00.000Z"
}
```

### 3. Activity log entries (shared)

- Storage: the shared activity-log store, not a Feel file.
- Written by: each saved calm moment adds one entry with a neutral label, "Two-minute calm". The key is `moments:<id>`. Each drill on Stressed now or Wait ten minutes adds an entry labelled "Stress sort" or "Waited before acting".
- Feel's own text is never copied into this entry.

## Record summary (computed, not stored)

`feelRecord` builds this from the stored data each time the page loads:

- `checkIns`: the number of check-ins.
- `last`: the newest check-in, or none.
- `help`: the action that has the most "better" results (at least one), with its title and counts.

## Lifecycle

- **Created**: when the person saves a check-in, a calm moment, or a drill.
- **Changed**: check-ins are not edited on this page. Calm moments are saved once and not changed.
- **Deleted**: the check-in page and the inner-record actions can delete one record or a whole list. Deleting also removes the matching activity entry.
- **Exported**: not checked for this app. No export control appears on this page.
- **Old records**: when a list reaches its cap, the oldest entries drop off the end after the next save. Malformed stored items are skipped when read.

## Links to other apps' data

- The activity log (shared).
- Bounce-backs and notes are in the same inner file but are read by other apps (see their folders).
