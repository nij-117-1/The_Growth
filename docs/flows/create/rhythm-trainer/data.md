# Rhythm trainer: data

## Records this tool writes

Each scored try writes two records: one practice-log entry and one activity-log entry. Both are written by the same save action, `logStudioAction` (`webui/src/features/gym/studio/actions.ts`). Nothing is written for a listen, for a stopped try, for a try with no taps, or for changing the level, speed, or pattern.

### 1. Practice log entry

- **Storage**: the per-person file named `gym.practice` (namespace `gym.practice`), kept as a JSON file in the app data folder. The folder is set by `USER_DATA_DIR`, or by `DATA_DIR` with a `user-data` subfolder.
- **Owner key**: the signed-in person's username, taken from the server's identity check.
- **Written**: once for each scored try that had at least one tap.
- **Read back**: on each visit, through `readStudioResults`. The recent-scores card reads the entries for the current level (activity starts with `rhythm.<level>`). The Music studio's plan reads all rhythm entries by day to count today's rounds.

Fields:

- **at**: text, a date and time in ISO form. Required. Set by the server when the entry is written.
- **kind**: text. Always `studio` for this tool.
- **activity**: text, up to 40 characters. Required. Made as `rhythm.` followed by the level name: `rhythm.Easy`, `rhythm.Medium`, or `rhythm.Hard`. The speed is not part of it.
- **correct**: whole number from 0 to 100 in normal use (the score). Required. Meaning: the try's score out of 100, from the tap matching.
- **total**: whole number, always 100. Required.
- **ms**: number or empty (null). Always empty for this tool.

Checks before writing (`actions.ts`): the activity text must match the allowed pattern and be 40 characters or fewer; correct and total must be whole numbers from 0 to 1000; correct must not be more than total.

### 2. Activity log entry

- **Storage**: the per-person file named `activity-log`, in the same folder.
- **Owner key**: the same username.
- **Written**: once for each scored try, as a separate record.

Fields:

- **key**: text. Required. Made as `gym:studio:` followed by a random identifier, so each try is its own entry.
- **day**: text, date only (YYYY-MM-DD), set on the server.
- **at**: text, a date and time in ISO form, set on the server.
- **source**: text. Always `gym`.
- **area**: text. Always `craft`.
- **proof**: text. Always `measured`.
- **label**: text. Always `Studio drill`.
- **masterSubjectId**: text or empty. The active skill at the time of saving, set by the activity-log store.
- **correct** and **total**: the same numbers as the practice log entry.

### 3. Tap times and the pattern

- **Tap times, the claps, and the pattern** are held in the browser while the try runs. They are not saved. Only the score is saved.

## Lifecycle

- **Created**: when a scored try with at least one tap ends.
- **Changed**: never. Each try adds a new entry.
- **Deleted**: this tool has no delete control.
- **Exported**: this tool has no export.
- **Retention**: the practice log keeps only its newest 5,000 entries (`LOG_LIMIT` in `webui/src/features/gym/practice/lib/log.ts`). The activity log keeps its newest 50,000 entries.
- **Old records**: kept as written. The recent-scores bars show the last seven entries at the level that have a total above zero.

## Links to other apps' data

- **Reads**: its own practice-log entries (activity starts with `rhythm.`). Entries from the ear and colour tools in the same file are ignored here.
- **Music plan**: the four-week path counts today's rhythm entries for the current week's level to show progress (`webui/src/features/gym/studio/lib/ladder.ts`). Its display is on the Music studio page, documented with [Craft Studios](../craft-studios/README.md).
- **Shares the practice log** with the other drills and with the Practice Log app (the Practice Log app is in the organise category and is not documented in this folder yet).
- **Writes to the activity log**, which is read by the activity log screens.

## Example record

Example (made-up values, not real data):

```json
{"at": "2027-01-03T07:30:00.000Z", "kind": "studio", "activity": "rhythm.Easy", "correct": 75, "total": 100, "ms": null}
```

Matching activity-log entry (example):

```json
{"key": "gym:studio:5d0e-example", "day": "2027-01-03", "at": "2027-01-03T07:30:00.000Z", "source": "gym", "area": "craft", "proof": "measured", "label": "Studio drill", "correct": 75, "total": 100}
```
