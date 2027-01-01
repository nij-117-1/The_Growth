# Colour trainer: data

## Records this tool writes

Each saved check or answer writes two records: one practice-log entry and one activity-log entry. Both are written by the same save action, `logStudioAction` (`webui/src/features/gym/studio/actions.ts`).

### 1. Practice log entry

- **Storage**: the per-person file named `gym.practice` (namespace `gym.practice`), kept as a JSON file in the app data folder. The folder is set by `USER_DATA_DIR`, or by `DATA_DIR` with a `user-data` subfolder.
- **Owner key**: the signed-in person's username, taken from the server's identity check.
- **Written**: once per Match check (after "Check my match") and once per Find the opposite answer (after an option is picked). Skip and Next colour write nothing.
- **Read back**: on each visit, through `readStudioResults`. The progress panel counts entries whose activity starts with `colour.match` or `colour.opposite`.

Fields:

- **at**: text, a date and time in ISO form. Required. Set by the server when the entry is written.
- **kind**: text. Always `studio` for this tool.
- **activity**: text, up to 40 characters. Required. Either `colour.match` (Match a colour) or `colour.opposite` (Find the opposite).
- **correct**: whole number from 0 to 1000. Required. Meaning for Match: the score out of 100. Meaning for Find the opposite: 1 when the answer was right, 0 when it was wrong.
- **total**: whole number from 0 to 1000. Required. Meaning for Match: 100. Meaning for Find the opposite: 1.
- **ms**: number or empty (null). Always empty for this tool.

Checks before writing (`actions.ts`): the activity text must match the allowed pattern and be 40 characters or fewer; correct and total must be whole numbers from 0 to 1000; correct must not be more than total.

### 2. Activity log entry

- **Storage**: the per-person file named `activity-log`, in the same folder.
- **Owner key**: the same username.
- **Written**: once per save, as a separate record.

Fields:

- **key**: text. Required. Made as `gym:studio:` followed by a random identifier, so each save is a separate entry.
- **day**: text, date only (YYYY-MM-DD), set on the server.
- **at**: text, a date and time in ISO form, set on the server.
- **source**: text. Always `gym`.
- **area**: text. Always `craft`.
- **proof**: text. Always `measured`.
- **label**: text. Always `Studio drill`.
- **masterSubjectId**: text or empty. The active skill at the time of saving, set by the activity-log store.
- **correct** and **total**: the same numbers as the practice log entry.

### 3. Colours and slider positions

- **Target colours, guesses, and Opposite rounds** are held in the browser only while the page is open. They are not saved. Only the scores and the right or wrong result are saved.

## Lifecycle

- **Created**: when a Match check or an Opposite answer is made.
- **Changed**: never. Each check adds a new entry.
- **Deleted**: this tool has no delete control.
- **Exported**: this tool has no export.
- **Retention**: the practice log keeps only its newest 5,000 entries (`LOG_LIMIT` in `webui/src/features/gym/practice/lib/log.ts`). The activity log keeps its newest 50,000 entries.
- **Old records**: kept as written. The Find the opposite result is stored as 1 or 0 out of 1, so one answer is one record.

## Links to other apps' data

- **Reads**: its own practice-log entries (`colour.match` and `colour.opposite`). Other studio entries in the same file are ignored by this tool.
- **Shares the practice log** with the other drills and with the Practice Log app (the Practice Log app is in the organise category and is not documented in this folder yet).
- **Writes to the activity log**, which is read by the activity log screens.

## Example record

Example (made-up values, not real data):

```json
{"at": "2027-01-03T10:40:00.000Z", "kind": "studio", "activity": "colour.match", "correct": 84, "total": 100, "ms": null}
```

```json
{"at": "2027-01-03T10:42:00.000Z", "kind": "studio", "activity": "colour.opposite", "correct": 1, "total": 1, "ms": null}
```

Matching activity-log entry (example):

```json
{"key": "gym:studio:7c1e-example", "day": "2027-01-03", "at": "2027-01-03T10:40:00.000Z", "source": "gym", "area": "craft", "proof": "measured", "label": "Studio drill", "correct": 84, "total": 100}
```
