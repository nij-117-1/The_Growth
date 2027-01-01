# Memory Drills: data

## Stored records

### 1. Practice log entries (memory rounds)

- **Name**: practice log, shared with the Gym's other exercises.
- **Storage**: a per-user file, `gym.practice.json`, under the user data folder (`USER_DATA_DIR`, default `DATA_DIR/user-data`), in a folder named for the user.
- **Owner key**: the signed-in user's name (folder name), set on the server.
- **Write frequency**: one entry per finished round.
- **Limit**: the newest 5000 entries are kept; older ones are dropped when the log is read and written (`normalizeLog` in `log.ts`, `LOG_LIMIT`).

Fields of one entry:

- `at`: time (ISO text). Set on the server. App.
- `kind`: text. For memory rounds it is `memory`. App.
- `activity`: text. One of `words`, `numbers`, `names`, `list`, or `palace`. Set from the page. Person picks by opening the drill.
- `correct`: whole number, 0 to 100. Items remembered. App, from the scoring.
- `total`: whole number, 1 to 100. Items asked. App.
- `ms`: number, 0 to 3,600,000. Time spent in the recall phase in milliseconds. App.

Example (made-up values, labelled Example):

```json
{ "at": "2027-01-01T10:00:00.000Z", "kind": "memory", "activity": "words", "correct": 7, "total": 10, "ms": 42000 }
```

### 2. Levels and last results (derived, not stored)

- Each drill's level and last result are recomputed from the practice log each time a page loads (`standings`).
- Rule: 80% or more moves up one level; under 50% moves down one level (never below 1, never above 10); otherwise the level stays.
- Fields: `level` (1 to 10), `last` (the last round's correct and total, or none).

### 3. Progress results (gym.results)

- **Name**: progress results list.
- **Storage**: per-user file `gym.results.json` in the user data folder.
- **Write frequency**: one entry per finished round, through `recordSession`.
- Fields written by the drill: `key` (text, starts `gym:memory:` and a random id), `result` (area `memory`, the drill title as `activity`, `correct`, `total`), and a `log` entry (area `mind`, label "Memory: <drill title>", proof "measured", `correct`, `total`). Source: `webui/src/features/gym/memory/actions.ts`.

### 4. Saved palaces

- **Name**: memory palaces.
- **Storage**: per-user file `gym.palaces.json` in the user data folder.
- **Owner key**: the signed-in user's name.
- **Write frequency**: on save, on each walk result, and on delete.
- **Limit**: up to 20 palaces; up to 20 places per palace.

Fields of one palace:

- `id`: text, up to 64 characters. Made on create. App.
- `name`: text, up to 60 characters, required. Person types it. Default example "My flat" (placeholder only).
- `places`: list of text, 3 to 20 items, each up to 60 characters. Person types one per line.
- `last`: optional, `correct` and `total` (whole numbers). App, from a walk. Kept only while the route stays the same.

Example (made-up values, labelled Example):

```json
{ "id": "example-palace", "name": "Example route", "places": ["Front door", "Hall table", "Sofa"], "last": { "correct": 2, "total": 3 } }
```

### 5. Own items saved to the Question Bank

- From "Now use it on something of yours", a question is added to `memory-questions.json` (see [Question Bank](../question-bank/data.md)).
- Fields: `question` (the text you typed, the answer is set to the same text in that form). Exact mapping was not traced in this app; see Open questions.

## Lifecycle

- **Created**: a round on finish; a palace on save; a question on "Save to spaced review".
- **Changed**: levels change by recomputing from the log; a palace changes on edit or walk.
- **Deleted**: a palace on delete. Practice log entries are not deleted by the drill pages; the log is capped at 5000 entries.
- **Exported**: no export for this app.
- **Old records**: entries with other `kind` values are ignored by the drill levels.

## Links to other apps' data

- Practice log entries are read by the Gym's other exercises and the progress page.
- Question Bank items created here appear in Spaced Revision and the Memory Quiz.

## Open questions

- The exact question and answer stored for "Now use it on something of yours" was not traced through `addMemoryQuestionAction`.
