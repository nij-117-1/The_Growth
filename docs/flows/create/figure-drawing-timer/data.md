# Figure drawing timer: data

## Records this tool writes

### 1. Practice log entry

- **Storage**: the per-person file named `gym.practice` (namespace `gym.practice`), kept as a JSON file in the app data folder. The folder is set by `USER_DATA_DIR`, or by `DATA_DIR` with a `user-data` subfolder. One file per person.
- **Owner key**: the signed-in person's username, taken from the server's identity check. The browser does not send it.
- **Written**: once for each finished session, either when the last pose ends or when "Stop and save" is pressed.
- **Read back**: on each visit to the page, and the rows are shown in the sessions summary (`readStudioResults` in `webui/src/features/gym/studio/data.ts`).

Fields:

- **at**: text, a date and time in ISO form. Required. Set by the server when the entry is written. Meaning: when the session was saved.
- **kind**: text, one of `think`, `memory`, `check`, `studio`. Required. This tool always writes `studio`. Set by the app.
- **activity**: text, up to 40 characters. Required. This tool always writes `figure`. Set by the app. Meaning: which drill the result belongs to.
- **correct**: whole number from 0 to 1000. Required. Meaning for this tool: poses drawn in the session. Set by the app.
- **total**: whole number from 0 to 1000. Required. Meaning for this tool: poses in the session. For a finished session, this is the number planned (5, 10 or 20). For a stopped session, it is the number started, so it equals `correct`. Set by the app.
- **ms**: number or empty (null). Required field, always empty for this tool. Meaning would be time spent, but this tool does not record it.

Checks applied before the entry is written (`webui/src/features/gym/studio/actions.ts`):

- **activity**: must match a small pattern of letters, digits, spaces and dots, and be 40 characters or fewer.
- **correct and total**: must be whole numbers from 0 to 1000.
- **correct**: must not be more than **total**.

When the entry is read, any value outside these rules is dropped or limited (`webui/src/features/gym/practice/lib/log.ts`).

### 2. Activity log entry

- **Storage**: the per-person file named `activity-log` in the same folder as above.
- **Owner key**: the same username as above.
- **Written**: once for each finished session, in the same save action, as a separate record.
- **Shown**: in the activity log, which is outside this folder (code in `webui/src/features/activity-log/`).

Fields:

- **key**: text. Required. Made as `gym:studio:` followed by a random identifier, so each saved session is a separate entry. Set by the app.
- **day**: text, date only (YYYY-MM-DD), set on the server.
- **at**: text, a date and time in ISO form, set on the server.
- **source**: text. Always `gym` for this tool.
- **area**: text. Always `craft` for this tool.
- **proof**: text. Always `measured`, meaning the result came from a scored exercise.
- **label**: text. Always `Studio drill`. A short neutral name, as the log requires.
- **masterSubjectId**: text or empty. The active skill at the time of saving, set by the activity-log store. Empty when no skill is active.
- **correct** and **total**: the same numbers as the practice log entry.

The activity log only keeps the newest 50,000 entries and removes duplicate keys when it writes.

### 3. Pictures and the drawing

- **Pictures**: files the person chooses are turned into temporary in-memory addresses in the browser. They are not saved, not sent to the server, and are released when replaced or when the person leaves the page.
- **Drawing**: the stick-figure pose is made at random in the browser and is not saved.

## Lifecycle

- **Created**: when a session finishes, by the save action.
- **Changed**: never. Each session adds new entries.
- **Deleted**: this tool has no delete control. The practice log keeps only the newest 5,000 entries (`LOG_LIMIT` in `log.ts`), so the oldest entries drop out when the limit is passed.
- **Exported**: this tool has no export.
- **Old records**: kept as written. Their meaning does not change when the tool changes.
- **Per-person session results file**: this tool does not write to the `gym.results` file, so its sessions do not appear in the trends that read that file (`trends` in `webui/src/features/gym/progress/lib/results.ts`).

## Links to other apps' data

- **Reads**: only its own practice-log entries (`kind` set to `studio`, `activity` set to `figure`). Other studio entries in the same file are ignored by this tool.
- **Shares the practice log** with the other drills and with the Practice Log app (the Practice Log app is in the organise category and is not documented in this folder yet).
- **Writes to the activity log**, which is read by the activity log screens.

## Example record

Example (made-up values, not real data):

```json
{"at": "2027-01-03T09:15:00.000Z", "kind": "studio", "activity": "figure", "correct": 5, "total": 5, "ms": null}
```

Matching activity-log entry (example):

```json
{"key": "gym:studio:3f2a-example", "day": "2027-01-03", "at": "2027-01-03T09:15:00.000Z", "source": "gym", "area": "craft", "proof": "measured", "label": "Studio drill", "correct": 5, "total": 5}
```
