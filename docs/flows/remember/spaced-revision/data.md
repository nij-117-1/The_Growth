# Spaced Revision: data

## Stored records

### Saved memory sets

- **Name**: saved memory sets.
- **Storage**: a file named `memory-sets.json` in the data folder (`DATA_DIR`, default `data`). The file holds one list under the key `sets`. It is shared by all owners; each record carries its own owner.
- **Owner key**: the `owner` field, set from the signed-in user's name on the server. Filtered on every read.
- **Subject key**: `masterSubjectId`, set when the set is created from the active master subject. It is fixed after creation.
- **Write frequency**: on create, on each grade, on each progress change, on each edit, on each delete, and when missed items are added.

Fields:

- `id`: text. Unique id, made on create. Person: no. App: yes.
- `owner`: text. The signed-in user's name. App.
- `masterSubjectId`: text or empty. Active master subject at creation. App.
- `title`: text. Short title from the topic, cut to 60 characters with "…" when longer. App.
- `topic`: text, 5 to 2000 characters. The text the person gave to Create mnemonics. Person.
- `technique`: text. The technique the person chose (may be empty). Person.
- `technique_used`: text, optional. The technique the model used. Model.
- `explanation`: text. The model's explanation. Model.
- `memory_hooks`: list of items, each with `concept` (text) and `hook` (text). Model, and the person can edit them.
- `retention_plan`: list of steps, each with `when` (text) and `task` (text). Model.
- `box`: whole number, 0 to 5 or more. Older review level used before the scheduler. Set to 1 on create. App.
- `dueAt`: time (ISO text). When the set is next due. Set to one day after creation. App, from the grade.
- `timesReviewed`: whole number, 0 or more. App.
- `timesRemembered`: whole number, 0 or more. Goes up on every grade except Again (Hard, Good, or Easy). App.
- `lastReviewedAt`: time or empty. App.
- `lastReviewEarly`: yes or no, optional. True when the last review was before the due time. App.
- `sched`: scheduler state, optional: `intervalDays` (number), `ease` (number, 1.3 to 3.0), `repetitions` (whole number), `lapses` (whole number). App.
- `reviewLog`: list, optional, newest last. Each entry has `at` (time), `grade` (again, hard, good, or easy), and `early` (yes or no). App.
- `completed_steps`: list of whole numbers, optional. Which retention steps are marked done. Person.
- `createdAt`, `updatedAt`: times. App.

Example (made-up values, labelled Example):

```json
{
  "id": "example-set-1",
  "owner": "example-user",
  "masterSubjectId": "example-subject",
  "title": "The 8 planets in order",
  "topic": "The 8 planets in order: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune",
  "technique": "Best Fit",
  "explanation": "A short sentence per planet links the order to a memory cue.",
  "memory_hooks": [{ "concept": "Mercury", "hook": "A mercury thermometer rising first." }],
  "retention_plan": [{ "when": "Day 1", "task": "Say the list from memory." }],
  "box": 1,
  "dueAt": "2027-01-02T09:00:00.000Z",
  "timesReviewed": 0,
  "timesRemembered": 0,
  "lastReviewedAt": null,
  "createdAt": "2027-01-01T09:00:00.000Z",
  "updatedAt": "2027-01-01T09:00:00.000Z"
}
```

Stored field names and types above come from `webui/src/features/learning/memory-revision/types/index.ts`.

## Lifecycle

- **Created**: by Save for revision on Create mnemonics. The first review is one day later.
- **Changed**: by a grade (schedule, counts, log), by a progress change (completed steps), or by an edit (title and hooks only).
- **Deleted**: by Delete set. The record is removed from the file. Missed items already added to the Question Bank stay there.
- **Exported**: no export of sets is in this app. Calendar export of retention steps is on Create mnemonics (a file download).
- **Old records**: sets saved before the scheduler have no `sched` or `reviewLog`. The scheduler fills them in on the first graded review, from the old `box` value.
- **Corrupt file**: if the file cannot be read or parsed, the app reports an error and writes nothing.

## Links to other apps' data

- Missed items are written to the Question Bank file (`memory-questions.json`). See the [Question Bank](../question-bank/data.md) app.
- Due counts come from the question bank too, for the Today card.
