# Think Drills: data

## Stored records

### 1. Saved progress (this app)

- Name: trainer progress, namespace `gym.think`.
- Storage: one JSON file per account, in the user-data folder under the app data folder (`DATA_DIR`, with `USER_DATA_DIR` able to change the folder). The file is named `gym.think.json` inside a folder for the account.
- Owner key: the signed-in username from `validateIdentity()`. Never from the browser.
- Write frequency: once for each answer, and read once per page load.

Fields, one object per skill (`logic`, `spatial`, `number`, `focus`):

- `level`: integer, 1 to 5. Required in the saved form; defaults to 1 when missing. Set by the app, from the progress rule.
- `streak`: integer, 0 or 1. Defaults to 0. Set by the app.
- `answered`: integer, 0 or more. Count of answers given for this skill. Set by the app.
- `recent`: list of true or false values, oldest first, at most 20. Set by the app.
- `times`: object with up to three lists, `maths`, `estimate`, and `spot`. Each list holds answer times in milliseconds (1 to 600000), at most 20, kept only for right answers in timed mode. Set by the app.

Allowed values and ranges come from `features/gym/think/lib/progress.ts` and `types.ts`.

### 2. Practice log (shared, written by this app)

- Name: practice log, namespace `gym.practice`.
- Storage: the same user-data folder, file `gym.practice.json`.
- Owner key: the signed-in username.
- Write frequency: one entry per answer and one entry per finished set.
- Cap: the newest 5000 entries are kept (`LOG_LIMIT`).

Fields, one entry:

- `at`: text, an ISO time set on the server. Required.
- `kind`: text. For this app, always `think`. Required.
- `activity`: text, up to 40 characters. For one answer, the question kind (for example `sequence`, `maths`, `spot`). For a finished set, `set:` followed by the drill id (for example `set:daily`). Set by the app.
- `correct`: integer. For one answer, 0 or 1. For a finished set, 0.
- `total`: integer, 0 to 1000. For one answer, 1. For a finished set, 0.
- `ms`: integer or null. Answer time for one answer when timed mode is on; null otherwise and for finished sets.

### 3. Dated result and activity-log entry (shared, written on a finished set)

- Name: gym results, namespace `gym.results`, and the activity log.
- Storage: user-data folder, file `gym.results.json`. The activity-log entry goes to the activity log (its own storage is not described here).
- Owner key: the signed-in username.
- Write frequency: once per finished set. A set id that was already recorded is not counted again.

Fields written for the dated result: `key` (`gym:think:<id>`), `at`, `area` (`think`), `activity` (the drill title), `correct`, and `total` (the set length).

Fields written for the activity-log entry: `key`, `day`, `at`, `source` (`gym`), `area` (`mind`), `label` (the drill title), `proof` (`measured`), `correct`, and `total`.

### 4. Browser-only switches

- Name: `think.untimed` and `think.timed`.
- Storage: this browser's local storage. Not sent to the server.
- Values: `"1"` when on, an empty string when off.
- Set by the person, with the checkboxes on the start screen.

## Example

Example (made-up values):

```
gym.think.json
  logic:   level 3, streak 1, answered 12, recent [true, false, true, true]
  spatial: level 1, streak 0, answered 0,  recent []
  number:  level 2, streak 0, answered 7,  recent [true, true, false], times { maths: [4200, 3100] }
  focus:   level 1, streak 0, answered 5,  recent [false, true]
```

## Lifecycle

- **Created**: the first time an answer is saved, or when the file is missing and the page reads defaults (all skills at level 1, no answers).
- **Changed**: on every answer, in the save step. A finished set writes the practice log, the dated result, and the activity-log entry.
- **Deleted**: no delete button is shown in this app's pages. `clearProgress` exists in the progress store. Whether any screen calls it was not checked (see `README.md`, Open questions).
- **Exported**: no export is found in this app.
- **Old records**: a saved progress value is clamped to its ranges when read. Practice-log entries that do not fit the shape are dropped when read. A damaged progress file is not replaced with defaults by this reader: the store's documentation says a damaged file throws (`features/user-data/lib/user-data-store.ts`).

## Links to other apps' data

- The practice log (`gym.practice`) is read by the Daily session, the My progress page, and the hub's 14-day strip. Those reads are documented in their own folders.
- The dated results are read by the My progress page.
