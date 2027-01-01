# Ear trainer: data

## Records this tool writes

Each answer writes two records: one practice-log entry and one activity-log entry. Both are written by the same save action, `logStudioAction` (`webui/src/features/gym/studio/actions.ts`). Nothing is written when a round starts, when a sound is replayed, or when the round result is shown.

### 1. Practice log entry

- **Storage**: the per-person file named `gym.practice` (namespace `gym.practice`), kept as a JSON file in the app data folder. The folder is set by `USER_DATA_DIR`, or by `DATA_DIR` with a `user-data` subfolder.
- **Owner key**: the signed-in person's username, taken from the server's identity check.
- **Written**: once for each answer.
- **Read back**: on each visit, through `readStudioResults`. The side panel counts this mode's entries (activity starts with `ear.<mode id>`) for the trend, the weak sounds, and today's count.

Fields:

- **at**: text, a date and time in ISO form. Required. Set by the server when the entry is written.
- **kind**: text. Always `studio` for this tool.
- **activity**: text, up to 40 characters. Required. Made as `ear.` followed by the mode id, a full stop, and the label of the correct sound. Examples: `ear.direction.Higher`, `ear.pair.Perfect 5th`, `ear.chords.Minor`. The label is the sound that was played, which is the right answer, not what the person picked.
- **correct**: whole number, 1 when the answer was right and 0 when it was wrong. Required.
- **total**: whole number, always 1. Required.
- **ms**: number or empty (null). Always empty for this tool.

Checks before writing (`actions.ts`): the activity text must match the allowed pattern (letters, digits, spaces, and dots, with at most two dotted parts after the first word) and be 40 characters or fewer; correct and total must be whole numbers from 0 to 1000; correct must not be more than total.

### 2. Activity log entry

- **Storage**: the per-person file named `activity-log`, in the same folder.
- **Owner key**: the same username.
- **Written**: once for each answer, as a separate record.

Fields:

- **key**: text. Required. Made as `gym:studio:` followed by a random identifier, so each answer is its own entry.
- **day**: text, date only (YYYY-MM-DD), set on the server.
- **at**: text, a date and time in ISO form, set on the server.
- **source**: text. Always `gym`.
- **area**: text. Always `craft`.
- **proof**: text. Always `measured`.
- **label**: text. Always `Studio drill`.
- **masterSubjectId**: text or empty. The active skill at the time of saving, set by the activity-log store.
- **correct** and **total**: the same numbers as the practice log entry.

### 3. Sounds, the question, and the round

- **The question's root note, the correct answer, and the round's answers** are held in the browser while the page is open. They are not saved. Only each answer's result is saved.

## Lifecycle

- **Created**: when an answer is given.
- **Changed**: never. Each answer adds a new entry.
- **Deleted**: this tool has no delete control.
- **Exported**: this tool has no export.
- **Retention**: the practice log keeps only its newest 5,000 entries (`LOG_LIMIT` in `webui/src/features/gym/practice/lib/log.ts`). The activity log keeps its newest 50,000 entries.
- **Old records**: kept as written. The trend and weak-sound counts are worked out from the entries each time the page loads, so they change as the window moves (the last 60 answers for weak sounds, the last 7 and the 7 days before for trends).

## Links to other apps' data

- **Reads**: its own practice-log entries (activity starts with `ear.`). Entries from the rhythm and colour tools in the same file are ignored here.
- **Music plan**: the four-week path reads the same entries, by mode and by day, to show today's progress and to decide the current week (`webui/src/features/gym/studio/lib/ladder.ts`). Its results appear on the Music studio page, which is documented with [Craft Studios](../craft-studios/README.md).
- **Shares the practice log** with the other drills and with the Practice Log app (the Practice Log app is in the organise category and is not documented in this folder yet).
- **Writes to the activity log**, which is read by the activity log screens.

## Example record

Example (made-up values, not real data):

```json
{"at": "2027-01-03T08:05:00.000Z", "kind": "studio", "activity": "ear.pair.Perfect 5th", "correct": 1, "total": 1, "ms": null}
```

Matching activity-log entry (example):

```json
{"key": "gym:studio:9ab4-example", "day": "2027-01-03", "at": "2027-01-03T08:05:00.000Z", "source": "gym", "area": "craft", "proof": "measured", "label": "Studio drill", "correct": 1, "total": 1}
```
